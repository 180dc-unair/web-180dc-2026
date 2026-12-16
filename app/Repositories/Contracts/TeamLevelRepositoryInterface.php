<?php

namespace App\Repositories\Contracts;

use App\Models\TeamLevel;
use Illuminate\Database\Eloquent\Collection;

interface TeamLevelRepositoryInterface
{
    /**
     * Seluruh level berurutan menurut pangkat, dengan jumlah anggota aktif.
     *
     * @return Collection<int, TeamLevel>
     */
    public function allByRank(): Collection;

    /** @param array<string, mixed> $data */
    public function create(array $data): TeamLevel;

    /** @param array<string, mixed> $data */
    public function update(TeamLevel $level, array $data): TeamLevel;

    public function delete(TeamLevel $level): void;
}
