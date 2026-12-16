<?php

namespace App\Http\Requests\TeamLevel;

use Illuminate\Foundation\Http\FormRequest;

class StoreTeamLevelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:1', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', 'unique:team_levels,slug'],
            'rank' => ['required', 'integer', 'min:1', 'max:100'],
        ];
    }
}
