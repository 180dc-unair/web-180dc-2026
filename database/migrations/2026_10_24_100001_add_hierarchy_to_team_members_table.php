<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('team_members', function (Blueprint $table) {
            $table->foreignUuid('level_id')->nullable()->after('image_id')->constrained('team_levels')->nullOnDelete();
            $table->string('position')->nullable()->after('slug');
            $table->string('department')->nullable()->after('position');
            $table->unsignedInteger('sort_order')->default(0)->after('is_active');

            $table->index(['level_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::table('team_members', function (Blueprint $table) {
            $table->dropIndex(['level_id', 'sort_order']);
            $table->dropConstrainedForeignId('level_id');
            $table->dropColumn(['position', 'department', 'sort_order']);
        });
    }
};
