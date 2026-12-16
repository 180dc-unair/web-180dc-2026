export type NavLink = {
    label: string;
    href: string;
};

export type FooterLinkGroup = {
    title: string;
    links: NavLink[];
};

export type SocialLink = NavLink & {
    icon: string;
};

export type HeroImage = {
    src: string;
    className: string;
};

export type BreadcrumbEntry = {
    label: string;
    href?: string;
};

export type Shard = {
    x: string;
    y: string;
    width: number;
    height: number;
    opacity: number;
};

export type FilterOption = {
    label: string;
    value: string;
};

export type MediaRef = {
    id: string;
    url: string;
};

export type ArticleCategory = {
    id: string;
    name: string;
    slug: string;
};

export type ArticleAuthor = {
    id: string;
    name: string;
    username: string;
};

export type Article = {
    id: string;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    status: string;
    view_count: number;
    published_at: string | null;
    author: ArticleAuthor | null;
    category: ArticleCategory | null;
    thumbnail: MediaRef | null;
    created_at: string;
    updated_at: string;
};

export type ProductType = 'digital' | 'physical';

export type ProductCategory = {
    id: string;
    name: string;
    slug: string;
};

export type Product = {
    id: string;
    title: string;
    slug: string;
    type: ProductType;
    status: string;
    short_description: string | null;
    description: string | null;
    price: string;
    stock: number;
    is_featured: boolean;
    is_best_seller: boolean;
    sold_count: number;
    /** Hanya dikirim server untuk admin; pembeli memakai OrderItem.download_url. */
    digital_file_url?: string | null;
    category: ProductCategory | null;
    image: MediaRef | null;
    created_at: string;
    updated_at: string;
};

export type Client = {
    id: string;
    name: string;
    slug: string;
    type: string;
    logo: MediaRef | null;
    website_url: string | null;
    is_featured: boolean;
    sort_order: number;
};

export type AuthUser = {
    id: string | number;
    name: string;
    username: string;
    email: string;
    role: string;
    created_at: string;
    updated_at: string;
};

export type LoginPayload = {
    email: string;
    password: string;
};

export type AuthResult = {
    user: AuthUser;
    token: string;
};

export type RegisterPayload = {
    name: string;
    username: string;
    email: string;
    password: string;
    password_confirmation: string;
};

export type CartItemProduct = {
    id: string;
    title: string;
    slug: string;
    type: ProductType;
    status: string;
    price: string;
    stock: number;
    image: MediaRef | null;
};

export type CartInvalidReason = 'inactive' | 'out_of_stock';

export type CartItem = {
    id: string;
    quantity: number;
    line_total_amount: string;
    product: CartItemProduct | null;
    is_valid: boolean;
    invalid_reason: CartInvalidReason | null;
};

export type CartSummary = {
    item_count: number;
    total_quantity: number;
    subtotal_amount: string;
    currency: string;
    invalid_items_count: number;
};

export type Cart = {
    id: string;
    user_id: string | number;
    items: CartItem[];
    summary: CartSummary;
};

export type OrderStatus = 'pending' | 'paid' | 'completed' | 'cancelled' | 'expired';

export type OrderItem = {
    id: string;
    item_type: 'product' | 'event';
    name: string;
    quantity: number;
    unit_price: string;
    total_price: string;
    /** Terisi hanya untuk produk digital pada pesanan yang sudah dibayar. */
    download_url: string | null;
    product?: { id: string; slug: string; image: MediaRef | null } | null;
    event?: { id: string; slug: string; image: MediaRef | null } | null;
};

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'cancelled';

export type PaymentGateway = 'manual' | 'midtrans';

export type PaymentMethod = {
    id: string;
    name: string;
    code: string;
    gateway: PaymentGateway;
    is_active: boolean;
};

export type PaymentInstructions = {
    bank?: string;
    account_number?: string;
    account_name?: string;
    note?: string;
    va_number?: string;
} | null;

export type Payment = {
    id: string;
    order_id: string;
    status: PaymentStatus;
    amount: string;
    currency: string;
    gateway: PaymentGateway;
    payment_url: string | null;
    gateway_reference: string | null;
    instructions: PaymentInstructions;
    proof?: { id: string; file_id: string; url: string } | null;
    expired_at: string | null;
    paid_at: string | null;
    payment_method?: PaymentMethod | null;
    created_at: string;
    updated_at: string;
};

export type Order = {
    id: string;
    order_number: string;
    status: OrderStatus;
    customer_name: string;
    customer_email: string;
    notes: string | null;
    currency: string;
    subtotal_amount: string;
    total_amount: string;
    item_count: number | null;
    can_cancel: boolean;
    can_pay: boolean;
    is_expired: boolean;
    paid_at: string | null;
    expired_at: string | null;
    items?: OrderItem[];
    payments?: Payment[];
    created_at: string;
    updated_at: string;
};

export type PageMeta = {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
};

export type CheckoutPayload = {
    customer_name?: string;
    customer_email?: string;
    notes?: string;
};

export type NamedRef = {
    id: string;
    name: string;
    slug: string;
};

export type ServiceCategory = NamedRef & {
    sort_order: number;
};

export type Service = {
    id: string;
    title: string;
    slug: string;
    short_description: string | null;
    description: string | null;
    category: NamedRef | null;
    icon: MediaRef | null;
    is_featured: boolean;
    is_active: boolean;
    sort_order: number;
    created_at: string;
    updated_at: string;
};

export type TeamLevelRef = {
    id: string;
    name: string;
    slug: string;
    /** Makin kecil makin tinggi; 1 = ketua. */
    rank: number;
};

export type TeamMember = {
    id: string;
    name: string;
    slug: string;
    position: string | null;
    department: string | null;
    sort_order: number;
    level: TeamLevelRef | null;
    email: string | null;
    linkedin_url: string | null;
    instagram_url: string | null;
    bio: string | null;
    is_active: boolean;
    image: MediaRef | null;
};

export type EventItem = {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    location: string | null;
    start_at: string | null;
    end_at: string | null;
    gdoc_url: string | null;
    status: string;
    price: string;
    is_paid: boolean;
    is_featured: boolean;
    category: NamedRef | null;
    image: MediaRef | null;
};

export type ListResult<T> = {
    items: T[];
    meta: PageMeta;
};

export type CommentAuthor = {
    id: string | number;
    name: string;
    username: string;
};

export type ArticleCommentItem = {
    id: string;
    article_id: string;
    parent_id: string | null;
    content: string;
    is_approved: boolean;
    user: CommentAuthor | null;
    replies?: ArticleCommentItem[];
    created_at: string;
    updated_at: string;
};
