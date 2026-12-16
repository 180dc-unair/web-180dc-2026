<?php

namespace Tests\Feature;

use App\Models\Article;
use App\Models\ArticleComment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class ArticleCommentApiTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role = 'user'): User
    {
        return User::query()->create([
            'role' => $role,
            'name' => ucfirst($role).' '.Str::random(4),
            'username' => $role.'-'.Str::random(8),
            'email' => $role.'-'.Str::random(8).'@example.com',
            'password' => Hash::make('password'),
        ]);
    }

    private function article(string $status = 'published'): Article
    {
        return Article::query()->create([
            'title' => 'Artikel '.Str::random(5),
            'slug' => 'artikel-'.Str::random(8),
            'content' => '<p>Isi</p>',
            'status' => $status,
            'published_at' => $status === 'published' ? now() : null,
        ]);
    }

    private function comment(Article $article, User $user, string $content = 'Komentar', array $extra = []): ArticleComment
    {
        return ArticleComment::query()->create($extra + [
            'article_id' => $article->id,
            'user_id' => $user->id,
            'content' => $content,
            'is_approved' => true,
        ]);
    }

    public function test_public_lists_only_approved_root_comments_with_approved_replies(): void
    {
        $article = $this->article();
        $author = $this->user();
        $root = $this->comment($article, $author, 'Root');
        $this->comment($article, $author, 'Balasan sah', ['parent_id' => $root->id]);
        $this->comment($article, $author, 'Balasan tertahan', ['parent_id' => $root->id, 'is_approved' => false]);
        $this->comment($article, $author, 'Root tertahan', ['is_approved' => false]);

        $response = $this->getJson("/api/articles/{$article->slug}/comments")->assertOk();

        $response->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.content', 'Root')
            ->assertJsonCount(1, 'data.0.replies')
            ->assertJsonPath('data.0.replies.0.content', 'Balasan sah')
            ->assertJsonPath('data.0.user.name', $author->name);
        $this->assertStringNotContainsString($author->email, $response->getContent());
    }

    public function test_comments_of_an_unpublished_article_are_not_public(): void
    {
        $draft = $this->article('draft');

        $this->getJson("/api/articles/{$draft->slug}/comments")->assertNotFound();
        $this->actingAs($this->user())->postJson("/api/articles/{$draft->slug}/comments", ['content' => 'Halo'])->assertNotFound();
    }

    public function test_only_authenticated_users_can_post_and_content_is_validated(): void
    {
        $article = $this->article();

        $this->postJson("/api/articles/{$article->slug}/comments", ['content' => 'Halo'])->assertUnauthorized();

        $user = $this->user();
        $this->actingAs($user)->postJson("/api/articles/{$article->slug}/comments", ['content' => 'Halo dunia'])
            ->assertCreated()
            ->assertJsonPath('data.content', 'Halo dunia')
            ->assertJsonPath('data.is_approved', true);

        $this->actingAs($user)->postJson("/api/articles/{$article->slug}/comments", ['content' => ''])->assertUnprocessable()->assertJsonValidationErrors('content');
        $this->actingAs($user)->postJson("/api/articles/{$article->slug}/comments", ['content' => str_repeat('a', 20001)])->assertUnprocessable();
    }

    public function test_replies_must_target_a_root_comment_of_the_same_article(): void
    {
        $article = $this->article();
        $other = $this->article();
        $user = $this->user();
        $root = $this->comment($article, $user);
        $reply = $this->comment($article, $user, 'Balasan', ['parent_id' => $root->id]);
        $foreign = $this->comment($other, $user);

        $this->actingAs($user)->postJson("/api/articles/{$article->slug}/comments", ['content' => 'Ok', 'parent_id' => $root->id])->assertCreated()->assertJsonPath('data.parent_id', $root->id);
        $this->actingAs($user)->postJson("/api/articles/{$article->slug}/comments", ['content' => 'Bersarang', 'parent_id' => $reply->id])->assertUnprocessable();
        $this->actingAs($user)->postJson("/api/articles/{$article->slug}/comments", ['content' => 'Lintas', 'parent_id' => $foreign->id])->assertUnprocessable();
    }

    public function test_owner_can_edit_and_delete_but_other_users_cannot(): void
    {
        $article = $this->article();
        $owner = $this->user();
        $stranger = $this->user();
        $comment = $this->comment($article, $owner, 'Asli');

        $this->actingAs($stranger)->patchJson("/api/article-comments/{$comment->id}", ['content' => 'Diretas'])->assertForbidden();
        $this->actingAs($stranger)->deleteJson("/api/article-comments/{$comment->id}")->assertForbidden();
        $this->assertSame('Asli', $comment->fresh()->content);

        $this->actingAs($owner)->patchJson("/api/article-comments/{$comment->id}", ['content' => 'Diedit'])->assertOk()->assertJsonPath('data.content', 'Diedit');
        $this->actingAs($owner)->deleteJson("/api/article-comments/{$comment->id}")->assertOk();
        $this->assertModelMissing($comment);
    }

    public function test_deleting_a_root_comment_removes_its_replies(): void
    {
        $article = $this->article();
        $user = $this->user();
        $root = $this->comment($article, $user);
        $reply = $this->comment($article, $user, 'Balasan', ['parent_id' => $root->id]);

        $this->actingAs($user)->deleteJson("/api/article-comments/{$root->id}")->assertOk();

        $this->assertModelMissing($reply);
    }

    public function test_only_admins_can_moderate_and_hidden_comments_leave_the_public_list(): void
    {
        $article = $this->article();
        $comment = $this->comment($article, $this->user());

        $this->actingAs($this->user())->patchJson("/api/article-comments/{$comment->id}/moderate", ['is_approved' => false])->assertForbidden();

        $admin = $this->user('admin');
        $this->actingAs($admin)->patchJson("/api/article-comments/{$comment->id}/moderate", ['is_approved' => false])->assertOk();

        // Admin masih melihat komentar tertahan; tamu tidak.
        $this->getJson("/api/articles/{$article->slug}/comments")->assertOk()->assertJsonCount(1, 'data');

        $this->app['auth']->forgetGuards();
        $this->getJson("/api/articles/{$article->slug}/comments")->assertOk()->assertJsonCount(0, 'data');
    }
}
