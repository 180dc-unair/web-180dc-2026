<?php

namespace App\Services;

use App\Models\TeamLevel;
use App\Repositories\Contracts\TeamLevelRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class TeamLevelService
{
    public function __construct(
        private readonly TeamLevelRepositoryInterface $repository,
    ) {}

    /** @return Collection<int, TeamLevel> */
    public function all(): Collection
    {
        return $this->repository->allByRank();
    }

    /** @param array<string, mixed> $data */
    public function create(array $data): TeamLevel
    {
        $data['slug'] = ($data['slug'] ?? null) ?: Str::slug($data['name']);

        return $this->repository->create($data);
    }

    /** @param array<string, mixed> $data */
    public function update(TeamLevel $level, array $data): TeamLevel
    {
        if (isset($data['name']) && ! isset($data['slug'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        return $this->repository->update($level, $data);
    }

    public function delete(TeamLevel $level): void
    {
        $this->repository->delete($level);
    }
}
