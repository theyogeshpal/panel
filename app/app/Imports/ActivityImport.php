<?php

namespace App\Imports;

use App\Models\Activities;
use App\Models\Objective;
use App\Models\Project;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Auth;
use Maatwebsite\Excel\Concerns\Importable;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithValidation;

class ActivityImport implements
    ToModel,
    WithHeadingRow,
    ShouldQueue,
    WithChunkReading,
    WithBatchInserts,
    WithValidation
{
    use Importable;

    public function model(array $row)
    {
        $project = Project::where('title', $row['project_name'])->first();
        $objective = Objective::where('title', $row['objective_name'])->first();
        $employeeId = Auth::id();

        return new Activities([
            'title'         => $row['activities_name'],
            'project_id'    => $project->id,
            'objective_id'  => $objective->id,
            'employee_id'   => $employeeId,
            'created_at'    => now(),
            'updated_at'    => now(),
        ]);
    }

    public function rules(): array
    {
        return [
            '*.activities_name'  => 'required|string|max:255',
            '*.project_name'     => 'required|string|exists:projects,title',
            '*.objective_name'   => 'required|string|exists:objective,title',
        ];
    }

    public function customValidationMessages(): array
    {
        return [
            '*.activities_name.required' => 'The activity name is required.',
            '*.project_name.required'    => 'The project name is required.',
            '*.project_name.exists'      => 'Project ":input" does not exist.',
            '*.objective_name.required'  => 'The objective name is required.',
            '*.objective_name.exists'    => 'Objective ":input" does not exist.',
        ];
    }

    public function prepareForValidation($data, $index)
    {
        return collect($data)->mapWithKeys(function ($value, $key) {
            return [$key => is_string($value) ? trim($value) : $value];
        })->toArray();
    }

    public function chunkSize(): int
    {
        return 500;
    }

    public function batchSize(): int
    {
        return 1000;
    }
}
