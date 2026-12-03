<?php

namespace App\Imports;

use App\Models\Activities;
use App\Models\FundingAgency;
use App\Models\Objective;
use App\Models\Project;
use App\Models\TimeLine;
use Carbon\Carbon;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Auth;
use Maatwebsite\Excel\Concerns\Importable;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;

class ProjectsImport implements
    ToModel,
    WithHeadingRow,
    ShouldQueue,
    WithChunkReading,
    WithBatchInserts,
    WithValidation,
    SkipsEmptyRows
{
    use Importable;

    private $processedCount = 0;
    private $skippedEmptyRows = 0;

    public function model(array $row)
    {
        // Skip if row is empty (after preparation)
        if ($this->isEmptyRow($row)) {
            $this->skippedEmptyRows++;
            return null;
        }

        $funding_agency = FundingAgency::where('name', $row['project_funding_agency'])->first();
        if (!$funding_agency) {
            throw new \Exception("Funding agency not found: " . $row['project_funding_agency']);
        }

        $employee = auth()->user()->id;

        $status       = $this->convertStatus($row['status'] ?? '');
        $hod_status   = $this->convertStatus($row['hod_status'] ?? '');
        $dean_status  = $this->convertStatus($row['dean_status'] ?? '');
        $adr_status   = $this->convertStatus($row['adr_status'] ?? '');
        $dr_status    = $this->convertStatus($row['dr_status'] ?? '');

        $this->processedCount++;

        return new Project([
            'title'                  => $row['project_name'],
            'fundagency_id'          => $funding_agency->id,
            'employee_id'            => $employee,
            'start_date'             => $this->convertExcelDate($row['start_date']),
            'end_date'               => $this->convertExcelDate($row['end_date']),
            'duration'               => $row['duration_in_year'],
            'budget'                 => $row['budget'],
            'project_type'           => $row['project_type'],
            'introduction'           => $row['introduction'],
            'description'            => $row['description'],
            'status'                 => $status,

            'hod_status'             => $hod_status,
            'hod_approved_comment'   => $row['hod_comment'],
            'hod_approved_date'      => $this->convertExcelDate($row['hod_approved_date']),

            'dean_status'            => $dean_status,
            'dean_approved_comment'  => $row['dean_comment'],
            'dean_approved_date'     => $this->convertExcelDate($row['dean_approved_date']),

            'adr_status'             => $adr_status,
            'adr_approved_comment'   => $row['adr_comment'],
            'adr_approved_date'      => $this->convertExcelDate($row['adr_approved_date']),

            'dr_status'              => $dr_status,
            'dr_approved_comment'    => $row['dr_comment'],
            'dr_approved_date'       => $this->convertExcelDate($row['dr_approved_date']),

            'created_at'             => now(),
            'updated_at'             => now(),
        ]);
    }

    protected function isEmptyRow($row)
    {
        // Check if all values in the row are empty
        foreach ($row as $value) {
            if (!empty($value) && $value !== '') {
                return false;
            }
        }
        return true;
    }

    protected function convertStatus($statusText)
    {
        $statusText = strtolower(trim($statusText ?? ''));
        if ($statusText === 'approved') return 1;
        if ($statusText === 'rejected') return 0;
        return 2; // pending or unknown
    }

    protected function convertExcelDate($value)
    {
        try {
            if (empty($value)) {
                return null;
            }

            if (is_numeric($value)) {
                return Carbon::instance(
                    \PhpOffice\PhpSpreadsheet\Shared\Date::excelToDateTimeObject($value)
                )->format('Y-m-d');
            }

            $envFormat = env('Date_Format', 'd-m-Y');

            if ($this->isValidDateFormat($value, $envFormat)) {
                return Carbon::createFromFormat($envFormat, $value)->format('Y-m-d');
            }

            return Carbon::parse($value)->format('Y-m-d');
        } catch (\Exception $e) {
            return null;
        }
    }

    protected function isValidDateFormat($date, $format)
    {
        try {
            $d = Carbon::createFromFormat($format, $date);
            return $d && $d->format($format) === $date;
        } catch (\Exception $e) {
            return false;
        }
    }

    public function rules(): array
    {
        return [
            'project_name'            => 'required',
            'project_funding_agency'  => 'required|exists:fundingagency,name',
            'start_date'              => 'required|date',
            'end_date'                => 'required|date|after_or_equal:start_date',
            'duration_in_year'        => 'required|numeric',
            'budget'                  => 'required|numeric',
            'project_type'            => 'required',
            'introduction'            => 'required',
            'description'             => 'required',
            'status'                  => 'required',

            'hod_status'              => 'required',
            'hod_comment'             => 'required',
            'hod_approved_date'       => 'required|date',

            'dean_status'             => 'required',
            'dean_comment'            => 'required',
            'dean_approved_date'      => 'required|date',

            'adr_status'              => 'required',
            'adr_comment'             => 'required',
            'adr_approved_date'       => 'required|date',

            'dr_status'               => 'required',
            'dr_comment'              => 'required',
            'dr_approved_date'        => 'required|date',
        ];
    }

    public function customValidationMessages(): array
    {
        return [
            // Project
            '*.project_name.required'           => 'Project name is required.',
            '*.project_funding_agency.required' => 'Funding agency is required.',
            '*.project_funding_agency.exists'   => 'Funding agency ":input" does not exist.',

            // Dates
            '*.start_date.required'            => 'Start date is required.',
            '*.start_date.date'                => 'Start date must be a valid date.',
            '*.end_date.required'              => 'End date is required.',
            '*.end_date.date'                  => 'End date must be a valid date.',
            '*.end_date.after_or_equal'        => 'End date must be after or equal to start date.',
            '*.hod_approved_date.required'     => 'HOD approved date is required.',
            '*.hod_approved_date.date'         => 'HOD approved date must be valid.',
            '*.dean_approved_date.required'    => 'Dean approved date is required.',
            '*.dean_approved_date.date'        => 'Dean approved date must be valid.',
            '*.adr_approved_date.required'     => 'ADR approved date is required.',
            '*.adr_approved_date.date'         => 'ADR approved date must be valid.',
            '*.dr_approved_date.required'      => 'DR approved date is required.',
            '*.dr_approved_date.date'          => 'DR approved date must be valid.',

            // Other Required Fields
            '*.duration_in_year.required'      => 'Duration in year is required.',
            '*.duration_in_year.numeric'       => 'Duration must be a number.',
            '*.budget.required'                => 'Budget is required.',
            '*.budget.numeric'                => 'Budget must be a number.',
            '*.project_type.required'          => 'Project type is required.',
            '*.introduction.required'          => 'Introduction is required.',
            '*.description.required'           => 'Description is required.',
            '*.status.required'                => 'Project status is required.',

            // HOD
            '*.hod_status.required'            => 'HOD status is required.',
            '*.hod_comment.required'           => 'HOD comment is required.',

            // Dean
            '*.dean_status.required'           => 'Dean status is required.',
            '*.dean_comment.required'          => 'Dean comment is required.',

            // ADR
            '*.adr_status.required'            => 'ADR status is required.',
            '*.adr_comment.required'           => 'ADR comment is required.',

            // DR
            '*.dr_status.required'             => 'DR status is required.',
            '*.dr_comment.required'            => 'DR comment is required.',
        ];
    }

    public function prepareForValidation($data, $index)
    {
        // Skip completely empty rows
        if ($this->isEmptyRow($data)) {
            $this->skippedEmptyRows++;
            return [];
        }

        // Clean and convert data
        foreach ($data as $key => $value) {
            if (is_string($value)) {
                $data[$key] = trim(preg_replace('/\s+/', ' ', $value));
            }

            // Convert date fields
            $dateFields = [
                'start_date', 'end_date',
                'hod_approved_date', 'dean_approved_date',
                'adr_approved_date', 'dr_approved_date'
            ];

            if (in_array($key, $dateFields) && !empty($data[$key])) {
                $converted = $this->convertExcelDate($data[$key]);
                if ($converted) {
                    $data[$key] = $converted;
                }
            }
        }

        return $data;
    }

    public function chunkSize(): int
    {
        return 500;
    }

    public function batchSize(): int
    {
        return 1000;
    }

    public function getProcessedCount()
    {
        return $this->processedCount;
    }

    public function getSkippedEmptyRowsCount()
    {
        return $this->skippedEmptyRows;
    }
}
