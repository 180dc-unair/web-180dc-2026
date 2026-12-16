<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('team_levels', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('slug')->unique();
            // Makin kecil makin tinggi (1 = ketua). Urutan tampil ditentukan oleh kolom ini.
            $table->unsignedInteger('rank')->default(1);
            $table->timestamps();

            $table->index('rank');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('team_levels');
    }
};
