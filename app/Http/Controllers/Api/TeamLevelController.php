<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TeamLevel\StoreTeamLevelRequest;
use App\Http\Requests\TeamLevel\UpdateTeamLevelRequest;
use App\Http\Resources\TeamLevelResource;
use App\Models\TeamLevel;
use App\Services\TeamLevelService;
use Illuminate\Http\JsonResponse;

class TeamLevelController extends Controller
{
    public function __construct(
        private readonly TeamLevelService $teamLevelService,
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'message' => 'Team levels retrieved successfully.',
            'data' => TeamLevelResource::collection($this->teamLevelService->all()),
        ]);
    }

    public function store(StoreTeamLevelRequest $request): JsonResponse
    {
        $level = $this->teamLevelService->create($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Team level created successfully.',
            'data' => new TeamLevelResource($level),
        ], 201);
    }

    public function update(UpdateTeamLevelRequest $request, TeamLevel $teamLevel): JsonResponse
    {
        $level = $this->teamLevelService->update($teamLevel, $request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Team level updated successfully.',
            'data' => new TeamLevelResource($level),
        ]);
    }

    public function destroy(TeamLevel $teamLevel): JsonResponse
    {
        $this->teamLevelService->delete($teamLevel);

        return response()->json([
            'status' => 'success',
            'message' => 'Team level deleted successfully.',
            'data' => null,
        ]);
    }
}
