<?php

namespace Database\Seeders;

use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\ArticleComment;
use App\Models\Client;
use App\Models\Event;
use App\Models\EventCategory;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\TeamLevel;
use App\Models\TeamMember;
use App\Models\User;
use Database\Seeders\Concerns\SeedsMedia;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Data demo lengkap untuk pengembangan lokal dan E2E: layanan, tim, klien, event, artikel,
 * komentar, produk (lewat DemoStoreSeeder), dan pesanan contoh.
 *
 *   php artisan db:seed --class=DemoContentSeeder
 *
 * Sumber fakta: UNAIR News, "180DC UNAIR, Wadahi Bakat Minat Mahasiswa di Bidang Konsultan"
 * (https://unair.ac.id/lihat-peluang-di-dunia-konsultan-mahasiswa-unair-inisiasi-180dc/).
 * Profil tim adalah tim pendiri sebagaimana diberitakan dan perlu diperiksa pemilik situs.
 * Klien, event, deskripsi layanan di luar tiga layanan awal, dan isi artikel adalah CONTOH.
 * Ditolak di production.
 */
class DemoContentSeeder extends Seeder
{
    use SeedsMedia;

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('DemoContentSeeder dilewati di production.');

            return;
        }

        $this->call([UserSeeder::class, PaymentMethodSeeder::class, DemoStoreSeeder::class]);

        $this->services();
        $this->team();
        $this->clients();
        $this->events();
        $this->articles();
        $this->orders();
    }

    protected function services(): void
    {
        $categories = collect([
            ['slug' => 'strategy-growth', 'name' => 'Strategy & Growth', 'sort_order' => 1],
            ['slug' => 'operations-organization', 'name' => 'Operations & Organization', 'sort_order' => 2],
            ['slug' => 'research-insights', 'name' => 'Research & Insights', 'sort_order' => 3],
            ['slug' => 'marketing-digital', 'name' => 'Marketing & Digital', 'sort_order' => 4],
        ])->mapWithKeys(fn (array $row) => [$row['slug'] => ServiceCategory::query()->updateOrCreate(['slug' => $row['slug']], $row)]);

        $list = fn (string $intro, array $items) => "<p>{$intro}</p><ul>".collect($items)->map(fn ($item) => "<li>{$item}</li>")->implode('').'</ul>';

        $services = [
            ['strategy-growth', 'strategic-planning', 'Strategic Planning', true,
                'Developing long-term roadmaps to scale impact and ensure organizational sustainability.',
                $list('We help your organization turn a broad mission into a focused plan that the whole team can follow. Typical deliverables:', [
                    'Situation analysis of your programs, stakeholders, and resources',
                    'A clear vision, priorities, and measurable targets',
                    'A 12-month roadmap with milestones and owners',
                    'A KPI framework to track progress'])],
            ['operations-organization', 'operational-growth', 'Operational Growth', true,
                'Optimizing internal processes and resources for maximum efficiency and reach.',
                $list('We look at how work actually gets done and remove what slows it down. Typical deliverables:', [
                    'Process mapping and bottleneck diagnosis',
                    'Draft standard operating procedures (SOPs)',
                    'Resource and workload allocation recommendations',
                    'A prioritized quick-win list for the first 30 days'])],
            ['research-insights', 'market-research', 'Market Research', true,
                'Deep-dive analysis into social sectors to uncover opportunities and risks.',
                $list('We gather and analyze evidence so decisions rest on data rather than assumptions. Typical deliverables:', [
                    'Desk research and competitor or peer benchmarking',
                    'Surveys or interviews with beneficiaries and customers',
                    'Opportunity sizing and risk mapping',
                    'A concise findings deck with recommendations'])],
            ['strategy-growth', 'business-model-pricing', 'Business Model & Pricing', true,
                'Designing sustainable revenue models and pricing that fit your customers and your mission.',
                $list('For social enterprises and MSMEs that need income to keep their mission going. Typical deliverables:', [
                    'Business model canvas and value proposition review',
                    'Pricing options with simple unit economics',
                    'Channel and partnership ideas',
                    'A basic financial projection template'])],
            ['operations-organization', 'organization-hr-design', 'Organization & HR Design', false,
                'Structuring roles, volunteers, and teams so your organization can grow without chaos.',
                $list('Clear roles make growth easier. Typical deliverables:', [
                    'Organization structure and role descriptions',
                    'Volunteer or staff onboarding flow',
                    'Performance and feedback routines',
                    'A simple capacity plan'])],
            ['research-insights', 'impact-measurement', 'Impact Measurement', false,
                'Defining what success looks like and how to measure it credibly.',
                $list('We help you move from activities to outcomes. Typical deliverables:', [
                    'Theory of change and logic model',
                    'Indicators and data-collection plan',
                    'A lightweight reporting dashboard template',
                    'Guidance for communicating results to funders'])],
            ['marketing-digital', 'marketing-brand-strategy', 'Marketing & Brand Strategy', false,
                'Positioning and messaging that helps the right people find and trust you.',
                $list('A clear story attracts supporters and customers. Typical deliverables:', [
                    'Audience and positioning review',
                    'Brand voice and key messages',
                    'A 3-month content and campaign plan',
                    'Social media and partnership recommendations'])],
            ['marketing-digital', 'digital-presence-umkm', 'Digital Presence for MSMEs (UMKM)', false,
                'Getting small businesses online with a practical, low-cost digital toolkit.',
                $list('Built for micro and small businesses starting their digital journey. Typical deliverables:', [
                    'Marketplace and social channel setup recommendations',
                    'Product listing and photography guidelines',
                    'Simple customer-service and order-handling flow',
                    'A starter analytics checklist'])],
        ];

        foreach ($services as $index => [$category, $slug, $title, $featured, $short, $description]) {
            Service::query()->updateOrCreate(['slug' => $slug], [
                'category_id' => $categories[$category]->id,
                'title' => $title,
                'short_description' => $short,
                'description' => $description,
                'is_featured' => $featured,
                'is_active' => true,
                'sort_order' => $index + 1,
            ]);
        }
    }

    protected function team(): void
    {
        $levels = collect([
            ['slug' => 'ketua', 'name' => 'Ketua', 'rank' => 1],
            ['slug' => 'wakil', 'name' => 'Wakil Ketua', 'rank' => 2],
            ['slug' => 'department-manager', 'name' => 'Department Manager', 'rank' => 3],
            ['slug' => 'staff', 'name' => 'Staff', 'rank' => 4],
        ])->mapWithKeys(fn (array $row) => [$row['slug'] => TeamLevel::query()->updateOrCreate(['slug' => $row['slug']], $row)]);

        // Tim pendiri dan jabatannya sebagaimana diberitakan UNAIR News; verifikasi dan perbarui sebelum dipakai publik.
        // Staf adalah placeholder CONTOH (tidak ada sumber publik untuk tingkat ini).
        $members = [
            ['Reza Nafi Rizqi Musyaffa', 'ketua', 'Founder & President', null, 1, 'Management, Faculty of Economics and Business (FEB) UNAIR.'],
            ['Michael Albert Theojaya', 'wakil', 'Vice President', null, 1, 'Faculty of Advanced Technology and Multidiscipline (FTMM) UNAIR.'],
            ['Riuges Gautama', 'department-manager', 'Director of Marketing', 'Marketing', 1, 'FEB UNAIR.'],
            ['Alldeira Lucky Syawalayesha', 'department-manager', 'Director of Human Resources', 'Human Resources', 2, 'Faculty of Law (FH) UNAIR.'],
            ['Amabel Brahmania Sebayang', 'department-manager', 'Director of Finance & Legal', 'Finance & Legal', 3, 'FEB UNAIR.'],
            ['Catherine Harijanto', 'department-manager', 'Director of Strategy & Growth', 'Strategy & Growth', 4, 'FEB UNAIR.'],
            ['Angeline Veronica', 'department-manager', 'Director of Client Engagement', 'Client Engagement', 5, 'FEB UNAIR.'],
            ['Muhammad Adnan Bayu Firdaus', 'department-manager', 'Director of Consulting', 'Consulting', 6, 'FTMM UNAIR.'],
        ];

        foreach ($members as [$name, $level, $position, $department, $order, $detail]) {
            $slug = Str::slug($name);

            TeamMember::query()->updateOrCreate(['slug' => $slug], [
                'name' => $name,
                'level_id' => $levels[$level]->id,
                'position' => $position,
                'department' => $department,
                'sort_order' => $order,
                'bio' => $detail,
                'is_active' => true,
                'image_id' => $this->media("team-{$slug}", "team-{$slug}.svg")->id,
            ]);
        }

        $staff = [
            ['Marketing', 'Content & Social Media'],
            ['Human Resources', 'Recruitment & Development'],
            ['Finance & Legal', 'Finance Associate'],
            ['Consulting', 'Project Consultant'],
        ];

        foreach ($staff as $index => [$department, $position]) {
            $number = $index + 1;
            $slug = "staff-contoh-{$number}";

            TeamMember::query()->updateOrCreate(['slug' => $slug], [
                'name' => "Staff Contoh {$number}",
                'level_id' => $levels['staff']->id,
                'position' => $position,
                'department' => $department,
                'sort_order' => $number,
                'bio' => 'Contoh data: ganti dengan anggota staf yang sebenarnya lewat panel admin.',
                'is_active' => true,
                'image_id' => $this->media("team-{$slug}", "team-staff-contoh-{$number}.svg")->id,
            ]);
        }
    }

    protected function clients(): void
    {
        // Organisasi fiktif sebagai contoh; ganti lewat panel admin.
        $clients = [
            ['Sahabat Tani Nusantara', 'CASE_COLLABORATION', true],
            ['Kopi Pesisir Collective', 'CASE_COLLABORATION', true],
            ['Rumah Belajar Pelangi', 'CASE_COLLABORATION', true],
            ['Batik Kita Koperasi', 'CASE_COLLABORATION', true],
            ['Warung Digital Surabaya', 'CASE_COLLABORATION', false],
            ['Yayasan Cahaya Asa', 'EVENT_COLLABORATION', true],
            ['Media Ruang Kota', 'MEDIA_PARTNER', false],
            ['Festival Inovasi Kampus', 'EVENT_COLLABORATION', false],
        ];

        foreach ($clients as $index => [$name, $type, $featured]) {
            $slug = Str::slug($name);

            Client::query()->updateOrCreate(['slug' => $slug], [
                'name' => $name,
                'type' => $type,
                'is_featured' => $featured,
                'sort_order' => $index + 1,
                'logo_id' => $this->media("client-{$slug}", "client-{$slug}.svg")->id,
            ]);
        }
    }

    protected function events(): void
    {
        $categories = collect([
            ['slug' => 'workshop', 'name' => 'Workshop'],
            ['slug' => 'case-competition', 'name' => 'Case Competition'],
            ['slug' => 'community', 'name' => 'Community'],
        ])->mapWithKeys(fn (array $row) => [$row['slug'] => EventCategory::query()->updateOrCreate(['slug' => $row['slug']], $row)]);

        // Tanggal relatif terhadap hari seed dijalankan agar selalu ada event mendatang.
        $events = [
            ['workshop', 'consulting-101-workshop', 'Consulting 101: From Problem to Recommendation', 14, 0, 'Surabaya (hybrid)', true, false,
                '<p>A beginner-friendly session on structuring a problem, forming hypotheses, and presenting a clear recommendation.</p><p>Open to students from all faculties.</p>', 'about-team.jpg'],
            ['case-competition', 'case-competition-bootcamp', 'Case Competition Bootcamp', 28, 35000, 'Universitas Airlangga, Surabaya', true, true,
                '<p>Hands-on bootcamp covering frameworks, structuring, and storytelling for case competitions, with a mock case and feedback.</p>', 'article-featured.jpg'],
            ['community', 'umkm-clinic-pricing-positioning', 'UMKM Clinic: Pricing & Positioning', 45, 0, 'Online', false, false,
                '<p>A free clinic where MSME owners bring a pricing or positioning question and get practical feedback from student consultants.</p>', 'article-impact-measurement.jpg'],
            ['workshop', 'alumni-sharing-careers-in-consulting', 'Alumni Sharing: Careers in Consulting', 60, 0, 'Online', false, false,
                '<p>Hear how professionals in consulting got started and what they look for in early-career candidates.</p>', 'article-systems-thinking.jpg'],
            ['community', 'social-impact-talk', 'Social Impact Talk (past event)', -30, 0, 'Surabaya', false, false,
                '<p>A past session on turning community needs into project briefs. Kept as sample data for the past-events view.</p>', 'article-eco-tourism.jpg'],
        ];

        foreach ($events as [$category, $slug, $title, $offsetDays, $price, $location, $featured, $paid, $description, $image]) {
            $start = now()->addDays($offsetDays)->setTime(13, 0);

            Event::query()->updateOrCreate(['slug' => $slug], [
                'category_id' => $categories[$category]->id,
                'image_id' => $this->media("event-{$slug}", $image)->id,
                'title' => $title,
                'description' => $description,
                'location' => $location,
                'start_at' => $start,
                'end_at' => $start->copy()->addHours(3),
                'status' => 'active',
                'price' => $price,
                'is_paid' => $paid && $price > 0,
                'is_featured' => $featured,
            ]);
        }
    }

    protected function articles(): void
    {
        $categories = collect([
            ['slug' => 'organization', 'name' => 'Organization'],
            ['slug' => 'insights', 'name' => 'Insights'],
            ['slug' => 'case-study', 'name' => 'Case Study'],
            ['slug' => 'theory', 'name' => 'Theory'],
        ])->mapWithKeys(fn (array $row) => [$row['slug'] => ArticleCategory::query()->updateOrCreate(['slug' => $row['slug']], $row)]);

        $author = User::query()->where('email', 'admin@180dc.com')->first()
            ?? User::query()->where('role', 'admin')->orderBy('created_at')->first();

        $articles = [
            ['organization', 'what-is-180dc-unair', 'What Is 180DC UNAIR? Student Consultants for MSMEs and Social Organizations', 'about-team.jpg', 1,
                'The Universitas Airlangga branch of the world’s largest student-led consultancy, and why it exists.',
                '<h2>A student-led consultancy</h2><p>180 Degrees Consulting (180DC) is described as the world’s largest student-run consultancy. It provides pro-bono consulting to non-profits, social organizations, MSMEs (UMKM), and social enterprises. The network spans more than 175 branches in over 35 countries.</p><h2>Why UNAIR</h2><p>The branch was initiated by Reza Nafi Rizqi Musyaffa, a management student at the Faculty of Economics and Business. He saw many UNAIR students interested in consulting but no environment to support them, and a chance to help MSMEs grow in Surabaya, the second-largest economic center in Indonesia.</p><h2>Lead integrity, conquer complexity</h2><p>The motto of 180DC UNAIR is “lead integrity, conquer complexity”: deliver excellent work while contributing to society, and build a bridge between students and the professional world.</p>'],
            ['organization', 'how-a-180dc-project-works', 'How a 180DC Consulting Project Works: Train, Deliver, Learn', 'toolkit-financial-model.jpg', 3,
                'From consultant training to client delivery and the feedback loop that makes the next team better.',
                '<h2>1. Train</h2><p>Student consultants first receive training in structuring problems, analysis, and client communication.</p><h2>2. Deliver</h2><p>Teams then spend time on a client’s real consulting project, working with the organization to define the problem and produce practical recommendations.</p><h2>3. Learn</h2><p>When the project ends, the client’s feedback is used to retrain consultants. This loop is what keeps quality improving between cohorts.</p><h2>What clients should prepare</h2><p>A clear point of contact, access to relevant data, and honest expectations about the time students can give alongside their studies.</p>'],
            ['insights', 'impact-measurement-101', 'Impact Measurement 101', 'article-impact-measurement.jpg', 5,
                'A simple way to move from counting activities to understanding outcomes.',
                '<h2>Activities are not impact</h2><p>Number of workshops held is an output. Impact is what changed for people because of them. Start by writing the change you want to see in one sentence.</p><h2>A minimal logic model</h2><p>List inputs, activities, outputs, outcomes, and impact in a single table. For each outcome choose one indicator you can realistically collect.</p><h2>Keep it lightweight</h2><p>A short survey before and after a program, plus two or three interviews, is often enough for a small organization to learn and report credibly.</p>'],
            ['case-study', 'revitalizing-local-eco-tourism', 'Revitalizing Local Eco-Tourism', 'article-eco-tourism.jpg', 7,
                'A sample case structure: diagnosing a village tourism initiative and prioritizing quick wins.',
                '<h2>The situation</h2><p>A community-run tourism initiative has beautiful sites but irregular visitors and no shared calendar or pricing.</p><h2>Diagnosis</h2><p>Interviews and a visitor survey point to three gaps: discoverability, packaged experiences, and booking friction.</p><h2>Recommendations</h2><p>Bundle three experiences into a weekend package, publish a monthly calendar, and use a single booking channel. Measure repeat visits after one quarter.</p><p><em>This is a sample case written for demonstration.</em></p>'],
            ['theory', 'systems-thinking-for-ngos', 'Systems Thinking for NGOs', 'article-systems-thinking.jpg', 9,
                'Why fixing one symptom often shifts the problem elsewhere, and how to map the system instead.',
                '<h2>Look for loops</h2><p>Many persistent problems are held in place by feedback loops. Mapping them shows where a small change can have a large effect.</p><h2>Draw before you decide</h2><p>Sketch actors, flows of money and information, and delays. Ask who benefits from the status quo.</p><h2>Test small</h2><p>Pilot an intervention at the leverage point you identified, then watch what else moves.</p>'],
            ['insights', 'future-of-social-entrepreneurship-in-southeast-asia', 'The Future of Social Entrepreneurship in Southeast Asia', 'article-featured.jpg', 12,
                'Emerging technologies and new funding models are reshaping how social enterprises grow.',
                '<h2>New funding models</h2><p>Blended finance, impact-linked loans, and community crowdfunding are giving social enterprises options beyond grants.</p><h2>Technology as an enabler</h2><p>Low-cost digital tools help small organizations reach customers, track outcomes, and report to supporters.</p><h2>What it means for students</h2><p>Student consultants can contribute analysis, structure, and energy, especially to organizations that cannot afford traditional advisory fees.</p>'],
        ];

        $created = [];

        foreach ($articles as [$category, $slug, $title, $image, $daysAgo, $excerpt, $content]) {
            $created[$slug] = Article::query()->updateOrCreate(['slug' => $slug], [
                'author_id' => $author?->id,
                'category_id' => $categories[$category]->id,
                'thumbnail_id' => $this->media("article-{$slug}", $image)->id,
                'title' => $title,
                'excerpt' => $excerpt,
                'content' => $content,
                'status' => 'published',
                'view_count' => 40 + ($daysAgo * 17),
                'published_at' => now()->subDays($daysAgo),
            ]);
        }

        $commenters = User::query()->whereIn('email', ['user@180dc.com', 'user2@180dc.com'])->get()->keyBy('email');
        $comments = [
            ['what-is-180dc-unair', 'user@180dc.com', 'Great overview. Is there an open call for new consultants this year?', true],
            ['what-is-180dc-unair', 'user2@180dc.com', 'Helpful explanation of the train, deliver, learn loop.', true],
            ['impact-measurement-101', 'user@180dc.com', 'The minimal logic model idea is easy to apply to our community project.', true],
            ['impact-measurement-101', 'user2@180dc.com', 'Awaiting moderation: can you share a template?', false],
        ];

        foreach ($comments as [$slug, $email, $content, $approved]) {
            if (! isset($created[$slug], $commenters[$email])) {
                continue;
            }

            ArticleComment::query()->firstOrCreate(
                ['article_id' => $created[$slug]->id, 'user_id' => $commenters[$email]->id, 'content' => $content],
                ['is_approved' => $approved],
            );
        }
    }

    private function orders(): void
    {
        $buyer = User::query()->where('email', 'user2@180dc.com')->first();
        $method = PaymentMethod::query()->where('code', 'manual_bca')->first();
        $products = Product::query()->whereIn('slug', ['180dc-casebook-vol-1', 'consulting-framework-bank', 'tote-bag-180dc', 'hoodie-180dc', 'sticker-pack'])->get()->keyBy('slug');

        if (! $buyer || ! $method || $products->count() < 5) {
            return;
        }

        $orders = [
            ['ORD-DEMO-0001', 'paid', -2, [['180dc-casebook-vol-1', 1]], true],
            ['ORD-DEMO-0002', 'completed', -6, [['tote-bag-180dc', 2]], true],
            ['ORD-DEMO-0003', 'cancelled', -4, [['hoodie-180dc', 1]], false],
            ['ORD-DEMO-0004', 'pending', 0, [['180dc-casebook-vol-1', 1], ['consulting-framework-bank', 1]], false],
            ['ORD-DEMO-0005', 'expired', -3, [['sticker-pack', 3]], false],
        ];

        foreach ($orders as [$number, $status, $offsetDays, $lines, $hasPayment]) {
            $total = collect($lines)->sum(fn (array $line) => (float) $products[$line[0]]->price * $line[1]);
            $createdAt = now()->addDays($offsetDays);

            $order = Order::query()->updateOrCreate(['order_number' => $number], [
                'user_id' => $buyer->id,
                'status' => $status,
                'customer_name' => $buyer->name,
                'customer_email' => $buyer->email,
                'subtotal_amount' => $total,
                'total_amount' => $total,
                'currency' => 'IDR',
                'notes' => 'Demo order',
                'paid_at' => in_array($status, ['paid', 'completed'], true) ? $createdAt->copy()->addHour() : null,
                'expired_at' => $status === 'pending' ? now()->addHours(20) : $createdAt->copy()->addHours(24),
            ]);
            $order->forceFill(['created_at' => $createdAt, 'updated_at' => $createdAt])->saveQuietly();

            if (! $order->items()->exists()) {
                foreach ($lines as [$slug, $quantity]) {
                    $product = $products[$slug];

                    OrderItem::query()->create([
                        'order_id' => $order->id,
                        'product_id' => $product->id,
                        'item_type' => 'product',
                        'name' => $product->title,
                        'quantity' => $quantity,
                        'unit_price' => $product->price,
                        'total_price' => (float) $product->price * $quantity,
                    ]);
                }
            }

            if ($hasPayment) {
                Payment::query()->updateOrCreate(['order_id' => $order->id, 'gateway' => 'manual'], [
                    'payment_method_id' => $method->id,
                    'status' => 'paid',
                    'amount' => $total,
                    'gateway_reference' => "MANUAL-{$number}-demo",
                    'proof_media_id' => $this->media("proof-{$number}", 'toolkit-financial-model.jpg')->id,
                    'paid_at' => $order->paid_at,
                    'expired_at' => $createdAt->copy()->addHours(24),
                ]);
            }
        }
    }
}
