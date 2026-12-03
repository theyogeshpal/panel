<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Employee;
use App\Models\EmployeeLeaveHistory;
use Carbon\Carbon;

class ResetEmployeeLeave extends Command
{
    protected $signature = 'leave:reset';

    protected $description = 'Yearly snapshot (no reset) - store current leave data in history';

    public function handle()
    {
        $this->info('Yearly leave snapshot started (no reset)...');

        $currentYear = Carbon::now()->year;

        $employees = Employee::with('employeeLeaveTypeDetail')->get();

        foreach ($employees as $employee) {
            // क्या एम्प्लॉयी के पास leave_type_detail है?
            if (!$employee->employeeLeaveTypeDetail) {
                $this->warn("Employee {$employee->id} has no leave_type_detail – skipping.");
                continue;
            }

            $currentSerialized = $employee->employeeLeaveTypeDetail->leave_type_detail;

            // हिस्ट्री टेबल में उसी साल की एंट्री अपडेट करें (या बनाएँ)
            EmployeeLeaveHistory::updateOrCreate(
                [
                    'employee_id' => $employee->id,
                    'year' => $currentYear,
                ],
                [
                    'leave_type_detail' => $currentSerialized,
                ]
            );

            $this->line("✅ Employee {$employee->id} – history saved/updated for year {$currentYear}");
        }

        $this->info('Leave snapshot completed successfully!');
        return 0;
    }
}