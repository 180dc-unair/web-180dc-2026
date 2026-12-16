<?php

namespace App\Repositories;

use App\Models\TeamLevel;
use App\Repositories\Contracts\TeamLevelRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;

class TeamLevelRepository implements TeamLevelRepositoryInterface
{
    public function allByRank(): Collection
    {
        return TeamLevel::query()
            ->withCount(['members' => fn ($query) => $query->where('is_active', true)])
            ->orderBy('rank')
            ->orderBy('name')
            ->get();
    }

    public function create(array $data): TeamLevel
    {
        return TeamLevel::query()->create($data);
    }

    public function update(TeamLevel $level, array $data): TeamLevel
    {
        $level->update($data);

        return $level->fresh();
    }

    public function delete(TeamLevel $level): void
    {
        // Anggota tidak dihapus: level_id mereka menjadi null (nullOnDelete).
        $level->delete();
    }
}
