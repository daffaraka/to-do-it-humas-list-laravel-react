<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('boards', function (Blueprint $table) {
            $table->boolean('is_lead_measure')->default(false)->after('kpi_id');
            $table->decimal('lead_target', 12, 2)->nullable()->after('is_lead_measure');
            $table->string('lead_unit', 100)->nullable()->after('lead_target');
            $table->string('lead_period', 30)->nullable()->after('lead_unit');
        });
    }

    public function down(): void
    {
        Schema::table('boards', function (Blueprint $table) {
            $table->dropColumn(['is_lead_measure', 'lead_target', 'lead_unit', 'lead_period']);
        });
    }
};
