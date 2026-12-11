<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->index(['department_id', 'position'], 'tasks_department_position_idx');
            $table->index('created_at', 'tasks_created_at_idx');
        });

        Schema::table('boards', function (Blueprint $table) {
            $table->index('department_id', 'boards_department_id_idx');
            $table->index('kpi_id', 'boards_kpi_id_idx');
        });

        Schema::table('kpis', function (Blueprint $table) {
            $table->index('department_id', 'kpis_department_id_idx');
        });

        Schema::table('task_user_histories', function (Blueprint $table) {
            $table->index(['task_id', 'created_at'], 'task_user_histories_task_created_idx');
        });

        Schema::table('comments', function (Blueprint $table) {
            $table->index(['task_id', 'created_at'], 'comments_task_created_idx');
        });

        Schema::table('notifications', function (Blueprint $table) {
            $table->index(['user_id', 'read', 'created_at'], 'notifications_user_read_created_idx');
        });

        Schema::table('avicenna_way_sheets', function (Blueprint $table) {
            $table->index('category', 'avicenna_way_sheets_category_idx');
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropIndex('tasks_department_position_idx');
            $table->dropIndex('tasks_created_at_idx');
        });

        Schema::table('boards', function (Blueprint $table) {
            $table->dropIndex('boards_department_id_idx');
            $table->dropIndex('boards_kpi_id_idx');
        });

        Schema::table('kpis', function (Blueprint $table) {
            $table->dropIndex('kpis_department_id_idx');
        });

        Schema::table('task_user_histories', function (Blueprint $table) {
            $table->dropIndex('task_user_histories_task_created_idx');
        });

        Schema::table('comments', function (Blueprint $table) {
            $table->dropIndex('comments_task_created_idx');
        });

        Schema::table('notifications', function (Blueprint $table) {
            $table->dropIndex('notifications_user_read_created_idx');
        });

        Schema::table('avicenna_way_sheets', function (Blueprint $table) {
            $table->dropIndex('avicenna_way_sheets_category_idx');
        });
    }
};
