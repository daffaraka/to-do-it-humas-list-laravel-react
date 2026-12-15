<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kpis', function (Blueprint $table): void {
            $table->mediumText('title')->change();
            $table->mediumText('description')->nullable()->change();
        });

        Schema::table('boards', function (Blueprint $table): void {
            $table->mediumText('title')->change();
            $table->mediumText('description')->nullable()->change();
            $table->mediumText('kondisi_aktual')->nullable()->change();
            $table->mediumText('target_akhir_tahun')->nullable()->change();
            $table->mediumText('output_akhir')->nullable()->change();
        });

        Schema::table('tasks', function (Blueprint $table): void {
            $table->mediumText('title')->change();
            $table->mediumText('description')->change();
        });
    }

    public function down(): void
    {
        Schema::table('kpis', function (Blueprint $table): void {
            $table->string('title')->change();
            $table->text('description')->nullable()->change();
        });

        Schema::table('boards', function (Blueprint $table): void {
            $table->string('title')->change();
            $table->text('description')->nullable()->change();
            $table->text('kondisi_aktual')->nullable()->change();
            $table->text('target_akhir_tahun')->nullable()->change();
            $table->text('output_akhir')->nullable()->change();
        });

        Schema::table('tasks', function (Blueprint $table): void {
            $table->string('title')->change();
            $table->text('description')->change();
        });
    }
};
