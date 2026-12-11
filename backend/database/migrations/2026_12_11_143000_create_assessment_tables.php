<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessment_settings', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('key')->unique();
            $table->json('value');
            $table->foreignUuid('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('assessment_board_accuracies', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('board_id')->unique()->constrained('boards')->cascadeOnDelete();
            $table->unsignedTinyInteger('stars')->default(5);
            $table->foreignUuid('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('assessment_notes', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->enum('scope', ['department', 'individual']);
            $table->string('target_id');
            $table->text('note')->nullable();
            $table->foreignUuid('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unique(['scope', 'target_id']);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessment_notes');
        Schema::dropIfExists('assessment_board_accuracies');
        Schema::dropIfExists('assessment_settings');
    }
};
