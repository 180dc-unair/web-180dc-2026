<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\AdminPageController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', fn () => Inertia::render('Landing/Index'))->name('landing');
Route::get('/login', fn () => Inertia::render('Auth/Login'))->name('auth.login');

Route::get('/articles', fn () => Inertia::render('Articles/Index'))->name('articles.index');
Route::get('/articles/{slug}', fn (string $slug) => Inertia::render('Articles/Show', ['slug' => $slug]))->name('articles.show');

Route::get('/about', fn () => Inertia::render('About/Index'))->name('about');
Route::get('/services', fn () => Inertia::render('Services/Index'))->name('services.index');
Route::get('/services/{slug}', fn (string $slug) => Inertia::render('Services/Show', ['slug' => $slug]))->name('services.show');

Route::get('/store', fn () => Inertia::render('Store/Index'))->name('store.index');
Route::get('/store/{slug}', fn (string $slug) => Inertia::render('Store/Show', ['slug' => $slug]))->name('store.show');

Route::get('/cart', fn () => Inertia::render('Cart/Index'))->name('cart.index');
Route::get('/checkout', fn () => Inertia::render('Checkout/Index'))->name('checkout.index');
Route::get('/orders', fn () => Inertia::render('Orders/Index'))->name('orders.index');
Route::get('/orders/{id}', fn (string $id) => Inertia::render('Orders/Show', ['id' => $id]))
    ->whereUuid('id')
    ->name('orders.show');

Route::get('/admin/login', [AdminAuthController::class, 'create'])->name('admin.login');
Route::post('/admin/login', [AdminAuthController::class, 'store'])->name('admin.login.store');
Route::get('/register', fn () => Inertia::render('Auth/Register'))->name('auth.register');

Route::prefix('admin')->middleware(['auth', 'admin'])->name('admin.')->group(function () {
    Route::get('/', [AdminPageController::class, 'dashboard'])->name('dashboard');
    Route::post('/logout', [AdminAuthController::class, 'destroy'])->name('logout');
    Route::get('/comments', [AdminPageController::class, 'comments'])->name('comments');
    Route::get('/orders', [AdminPageController::class, 'orders'])->name('orders');
    Route::get('/payments', [AdminPageController::class, 'payments'])->name('payments');
    Route::get('/{resourceKey}', [AdminPageController::class, 'resource'])
        ->whereIn('resourceKey', [
            'products', 'product-categories', 'services', 'service-categories',
            'clients', 'articles', 'article-categories',
            'team-members', 'team-levels', 'event-categories', 'events',
            'users',
            'payment-methods',
        ])
        ->name('resource');
});
