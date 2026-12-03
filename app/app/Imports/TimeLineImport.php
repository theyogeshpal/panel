<?php

namespace App\Imports;

use App\Models\Activities;
use App\Models\FundingAgency;
use App\Models\Objective;
use App\Models\Project;
use App\Models\TimeLine;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Auth;
use Maatwebsite\Excel\Concerns\Importable;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithValidation;

class TimeLineImport implements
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
        $activities = Activities::where('title', $row['activities_name'])->first();
        $employee = auth()->user()->id;

        return new TimeLine([
            'title'                  => $row['time_line_name'],
            'project_id'            => $project->id,
            'objective_id'            => $objective->id,
            'activities_id'            => $activities->id,
            'employee_id'            => $employee,
            'deliverable'                  => $row['deliverable'],
            'outcome'                  => $row['outcome'],
            'created_at'             => now(),
            'updated_at'             => now(),
        ]);
    }


    public function rules(): array
    {
        return [
            'time_line_name'          => 'required',
            'project_name'            => 'required|exists:projects,title',
            'objective_name'            => 'required|exists:objective,title',
            'activities_name'            => 'required|exists:activities,title',
            'deliverable'          => 'nullable',
            'outcome'          => 'nullable',
        ];
    }

     public function customValidationMessages(): array
    {
        return [
            '*.time_line_name.required' => 'The Time Line name is required.',
            '*.project_name.required'    => 'The project name is required.',
            '*.project_name.exists'      => 'Project ":input" does not exist.',
            '*.objective_name.required' => 'The Objective name is required.',
            '*.objective_name.exists'      => 'Objective ":input" does not exist.',
            '*.activities_name.required' => 'The Activities name is required.',
            '*.activities_name.exists'      => 'Activities ":input" does not exist.',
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
