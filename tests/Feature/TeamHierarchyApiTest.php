<?php

namespace Tests\Feature;

use App\Models\TeamLevel;
use App\Models\TeamMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class TeamHierarchyApiTest extends TestCase
{
    use RefreshDatabase;

    private function level(string $name, int $rank): TeamLevel
    {
        return TeamLevel::query()->create(['name' => $name, 'slug' => str($name)->slug()->toString(), 'rank' => $rank]);
    }

    private function member(string $name, ?TeamLevel $level = null, array $extra = []): TeamMember
    {
        return TeamMember::query()->create($extra + [
            'name' => $name,
            'slug' => str($name)->slug()->toString(),
            'level_id' => $level?->id,
            'is_active' => true,
        ]);
    }

    private function admin(): User
    {
        return User::query()->create(['role' => 'admin', 'name' => 'Admin', 'username' => 'team-admin', 'email' => 'team@example.com', 'password' => Hash::make('password')]);
    }

    public function test_levels_are_listed_by_rank_with_active_member_counts(): void
    {
        $staff = $this->level('Staff', 4);
        $chair = $this->level('Ketua', 1);
        $this->member('Ayu', $chair);
        $this->member('Budi', $staff);
        $this->member('Citra', $staff);
        $this->member('Nonaktif', $staff, ['is_active' => false]);

        $this->getJson('/api/team-levels')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Ketua')
            ->assertJsonPath('data.0.members_count', 1)
            ->assertJsonPath('data.1.name', 'Staff')
            ->assertJsonPath('data.1.members_count', 2);
    }

    public function test_members_are_ordered_by_level_rank_then_manual_order_then_name_with_unleveled_last(): void
    {
        $chair = $this->level('Ketua', 1);
        $vice = $this->level('Wakil', 2);
        $manager = $this->level('Manager', 3);

        $this->member('Zahra', $manager, ['sort_order' => 1]);
        $this->member('Yusuf', $manager, ['sort_order' => 2]);
        $this->member('Tanpa Level');
        $this->member('Wulan', $vice);
        $this->member('Alim', $manager, ['sort_order' => 1]);
        $this->member('Kirana', $chair);

        $names = collect($this->getJson('/api/team-members')->assertOk()->json('data'))->pluck('name')->all();

        $this->assertSame(['Kirana', 'Wulan', 'Alim', 'Zahra', 'Yusuf', 'Tanpa Level'], $names);
    }

    public function test_member_payload_contains_level_position_and_department(): void
    {
        $manager = $this->level('Department Manager', 3);
        $this->member('Riuges', $manager, ['position' => 'Director of Marketing', 'department' => 'Marketing']);

        $this->getJson('/api/team-members')
            ->assertOk()
            ->assertJsonPath('data.0.position', 'Director of Marketing')
            ->assertJsonPath('data.0.department', 'Marketing')
            ->assertJsonPath('data.0.level.slug', 'department-manager')
            ->assertJsonPath('data.0.level.rank', 3);
    }

    public function test_members_can_be_filtered_by_level_and_department(): void
    {
        $manager = $this->level('Manager', 3);
        $staff = $this->level('Staff', 4);
        $this->member('A', $manager, ['department' => 'Marketing']);
        $this->member('B', $staff, ['department' => 'Marketing']);
        $this->member('C', $staff, ['department' => 'Consulting']);

        $this->getJson('/api/team-members?level_slug=staff')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson("/api/team-members?level_id={$manager->id}")->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/team-members?department=Marketing')->assertOk()->assertJsonPath('meta.total', 2);
    }

    public function test_only_admins_manage_levels_and_the_input_is_validated(): void
    {
        $this->postJson('/api/team-levels', ['name' => 'Baru', 'rank' => 1])->assertUnauthorized();
        $this->actingAs(User::query()->create(['role' => 'user', 'name' => 'U', 'username' => 'u-team', 'email' => 'u@example.com', 'password' => Hash::make('password')]))
            ->postJson('/api/team-levels', ['name' => 'Baru', 'rank' => 1])->assertForbidden();

        $admin = $this->admin();
        $this->actingAs($admin)->postJson('/api/team-levels', ['name' => 'Koordinator Tim', 'rank' => 3])
            ->assertCreated()->assertJsonPath('data.slug', 'koordinator-tim')->assertJsonPath('data.rank', 3);
        $this->actingAs($admin)->postJson('/api/team-levels', ['name' => 'Tanpa Pangkat'])->assertUnprocessable()->assertJsonValidationErrors('rank');
        $this->actingAs($admin)->postJson('/api/team-levels', ['name' => 'Ganda', 'slug' => 'koordinator-tim', 'rank' => 4])->assertUnprocessable()->assertJsonValidationErrors('slug');
    }

    public function test_admin_can_rename_reorder_and_delete_a_level_without_deleting_members(): void
    {
        $level = $this->level('Staff', 4);
        $member = $this->member('Dewi', $level);
        $admin = $this->admin();

        $this->actingAs($admin)->patchJson("/api/team-levels/{$level->id}", ['name' => 'Anggota', 'rank' => 5])
            ->assertOk()->assertJsonPath('data.name', 'Anggota')->assertJsonPath('data.rank', 5);

        $this->actingAs($admin)->deleteJson("/api/team-levels/{$level->id}")->assertOk();
        $this->assertModelMissing($level);
        $this->assertNull($member->fresh()->level_id);
        $this->assertModelExists($member);
    }

    public function test_admin_page_for_team_levels_is_served_to_admins_only(): void
    {
        $this->get('/admin/team-levels')->assertRedirect();

        $this->actingAs($this->admin())->get('/admin/team-levels')->assertOk();
    }

    public function test_admin_can_assign_a_member_to_a_level(): void
    {
        $level = $this->level('Wakil', 2);
        $member = $this->member('Eka');

        $admin = $this->admin();
        $this->actingAs($admin)->patchJson("/api/team-members/{$member->id}", ['level_id' => $level->id, 'position' => 'Vice President', 'sort_order' => 2])
            ->assertOk()->assertJsonPath('data.level.name', 'Wakil')->assertJsonPath('data.position', 'Vice President');

        $this->actingAs($admin)->patchJson("/api/team-members/{$member->id}", ['level_id' => '00000000-0000-0000-0000-000000000000'])->assertUnprocessable();
    }
}
