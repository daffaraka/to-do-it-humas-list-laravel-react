<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kpis', function (Blueprint $table) {
            $table->decimal('baseline_value', 12, 2)->nullable()->after('description');
            $table->decimal('target_value', 12, 2)->nullable()->after('baseline_value');
            $table->string('measurement_unit', 100)->nullable()->after('target_value');
        });
    }

    public function down(): void
    {
        Schema::table('kpis', function (Blueprint $table) {
            $table->dropColumn(['baseline_value', 'target_value', 'measurement_unit']);
        });
    }
};
