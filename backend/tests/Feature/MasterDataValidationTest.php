<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MasterDataValidationTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private Department $department;
    private Role $adminRole;

    protected function setUp(): void
    {
        parent::setUp();

        $this->department = Department::create(['name' => 'Departemen IT']);
        $this->adminRole = Role::create(['name' => 'Admin']);
        $this->adminUser = User::create([
            'name' => 'Admin Test',
            'email' => 'admin@test.local',
            'password' => Hash::make('secret123'),
            'department_id' => $this->department->id,
            'role_id' => $this->adminRole->id,
        ]);

        Sanctum::actingAs($this->adminUser);
    }

    public function test_department_and_category_return_422_on_empty_name(): void
    {
        $this->postJson('/api/departments', ['name' => ''])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);

        $this->postJson('/api/kategori-program-kerja', ['name' => ''])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name']);
    }

    public function test_user_creation_succeeds_and_returns_422_on_invalid_input(): void
    {
        $this->postJson('/api/users', [
            'name' => '',
            'email' => 'bukan-email',
            'password' => '123',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password', 'departmentId', 'roleId']);

        $this->postJson('/api/users', [
            'name' => 'User Baru',
            'email' => 'userbaru@test.local',
            'password' => 'password123',
            'departmentId' => $this->department->id,
            'roleId' => $this->adminRole->id,
            'departmentIds' => [$this->department->id],
        ])->assertStatus(201);
    }

    public function test_kpi_and_board_accept_very_long_title_and_description(): void
    {
        $longTitle = str_repeat('Judul sangat panjang untuk pengujian master data. ', 15);
        $longDescription = str_repeat('Deskripsi detail panjang untuk pengujian kolom mediumtext. ', 200);

        $kpiResponse = $this->postJson('/api/kpis', [
            'title' => $longTitle,
            'description' => $longDescription,
            'targetDate' => '2026-12-31',
            'departmentId' => $this->department->id,
            'bobotKpi' => 50,
        ])->assertStatus(201);

        $kpiId = $kpiResponse->json('id');

        $this->postJson('/api/boards', [
            'title' => $longTitle,
            'description' => $longDescription,
            'kpiId' => $kpiId,
            'startDate' => '2026-01-01',
            'targetDate' => '2026-12-31',
            'prioritas' => 'high',
            'bobotBoard' => 25,
        ])->assertStatus(201);
    }

    public function test_kpi_and_board_return_422_on_invalid_payload(): void
    {
        $this->postJson('/api/kpis', [
            'title' => '',
            'targetDate' => '',
            'bobotKpi' => 150,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'targetDate', 'bobotKpi']);

        $this->postJson('/api/boards', [
            'title' => '',
            'startDate' => '2026-12-10',
            'targetDate' => '2026-12-01',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'targetDate']);
    }
}
