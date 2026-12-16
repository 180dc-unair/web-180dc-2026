<?php

namespace App\Repositories;

use App\Models\TeamLevel;
use App\Models\TeamMember;
use App\Repositories\Contracts\TeamMemberRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;

class TeamMemberRepository implements TeamMemberRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginate(array $filters = [], bool $includeInactive = false): LengthAwarePaginator
    {
        $perPage = (int) ($filters['per_page'] ?? 15);
        $perPage = max(1, min(100, $perPage));

        return TeamMember::query()
            ->with(['image', 'level'])
            ->when(! $includeInactive, fn ($q) => $q->where('is_active', true))
            ->when($includeInactive && isset($filters['is_active']), function ($q) use ($filters) {
                $val = filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                if ($val !== null) {
                    $q->where('is_active', $val);
                }
            })
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($qq) use ($search) {
                    $qq->whereLike('name', "%{$search}%")
                        ->orWhereLike('email', "%{$search}%")
                        ->orWhereLike('bio', "%{$search}%")
                        ->orWhereLike('slug', "%{$search}%");
                });
            })
            ->when($filters['level_id'] ?? null, fn ($q, $levelId) => $q->where('level_id', $levelId))
            ->when($filters['level_slug'] ?? null, fn ($q, $slug) => $q->whereHas('level', fn ($qq) => $qq->where('slug', $slug)))
            ->when($filters['department'] ?? null, fn ($q, $department) => $q->where('department', $department))
            ->when($filters['sort'] ?? null, function ($q, $sort) use ($filters) {
                $direction = ($filters['direction'] ?? 'asc') === 'desc' ? 'desc' : 'asc';
                $allowed = ['name', 'created_at', 'slug'];
                if (in_array($sort, $allowed, true)) {
                    $q->orderBy($sort, $direction);
                }
            }, fn ($q) => $q
                // Urutan berjenjang: pangkat level (1 = teratas), lalu urutan manual, lalu nama.
                // Anggota tanpa level di paling akhir.
                ->orderByRaw('(select count(*) from team_levels where team_levels.id = team_members.level_id) = 0')
                ->orderBy(TeamLevel::query()->select('rank')->whereColumn('team_levels.id', 'team_members.level_id'))
                ->orderBy('sort_order')
                ->orderBy('name'))
            ->paginate($perPage)
            ->appends($filters);
    }

    public function findById(string $id, bool $includeInactive = false): ?TeamMember
    {
        // PostgreSQL melempar error SQL untuk nilai non-UUID pada kolom uuid; perlakukan sebagai tidak ditemukan.
        if (! Str::isUuid($id)) {
            return null;
        }

        return TeamMember::query()
            ->with(['image', 'level'])
            ->when(! $includeInactive, fn ($q) => $q->where('is_active', true))
            ->where('id', $id)
            ->first();
    }

    public function findByIdWithInactive(string $id): ?TeamMember
    {
        if (! Str::isUuid($id)) {
            return null;
        }

        return TeamMember::query()->with(['image', 'level'])->where('id', $id)->first();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): TeamMember
    {
        return TeamMember::query()->create($data)->load(['image', 'level']);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(TeamMember $teamMember, array $data): TeamMember
    {
        $teamMember->update($data);

        return $teamMember->fresh(['image', 'level']);
    }

    public function delete(TeamMember $teamMember): void
    {
        $teamMember->delete();
    }
}
