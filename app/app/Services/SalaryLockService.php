<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\Payslip;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SalaryLockService
{
    /**
     * Standardize month and year input to normalized formats.
     * Supports formats like 'October 2025', '2025-10', '10-2025', or numeric month & year.
     *
     * @param string|int $month
     * @param string|int|null $year
     * @return array ['month_year' => 'October 2025', 'carbon' => Carbon, 'month' => int, 'year' => int, 'formatted' => '2025-10']
     */
    public static function normalizePeriod($month, $year = null): array
    {
        if ($year !== null && is_numeric($month) && is_numeric($year)) {
            $carbon = Carbon::createFromDate((int)$year, (int)$month, 1)->startOfDay();
        } else {
            $input = trim((string)$month);
            if ($year !== null && !empty($year)) {
                $input .= ' ' . trim((string)$year);
            }
            $carbon = Carbon::parse(str_replace('-', ' ', $input))->startOfDay()->day(1);
        }

        return [
            'month_year' => $carbon->format('F Y'),
            'carbon'     => $carbon,
            'month'      => (int)$carbon->month,
            'year'       => (int)$carbon->year,
            'formatted'  => $carbon->format('Y-m'),
        ];
    }

    /**
     * Check if salary is locked/closed for a given employee and period.
     *
     * @param int $employeeId
     * @param string|int $month
     * @param string|int|null $year
     * @return bool
     */
    public static function isSalaryLocked(int $employeeId, $month, $year = null): bool
    {
        $period = self::normalizePeriod($month, $year);

        return DB::table('payslips')
            ->where('employee_id', $employeeId)
            ->where('month_year', $period['month_year'])
            ->where(function ($q) {
                $q->where('is_closed', 1)
                  ->orWhere('status', 'CLOSED');
            })
            ->exists();
    }

    /**
     * Assert that salary for the given employee and period is NOT closed/locked.
     * Throws ValidationException if locked.
     *
     * @param int|Employee $employee
     * @param string|int $month
     * @param string|int|null $year
     * @throws ValidationException
     */
    public static function assertSalaryNotLocked($employee, $month, $year = null): void
    {
        $employeeId = $employee instanceof Employee ? $employee->id : (int)$employee;
        $period = self::normalizePeriod($month, $year);

        $lockedPayslip = DB::table('payslips')
            ->where('employee_id', $employeeId)
            ->where('month_year', $period['month_year'])
            ->where(function ($q) {
                $q->where('is_closed', 1)
                  ->orWhere('status', 'CLOSED');
            })
            ->first();

        if ($lockedPayslip) {
            $empName = $employee instanceof Employee
                ? ($employee->full_name ?: ($employee->first_name . ' ' . $employee->last_name))
                : (DB::table('employees')->where('id', $employeeId)->value(DB::raw("CONCAT(first_name, ' ', last_name)")) ?: "ID #{$employeeId}");

            throw ValidationException::withMessages([
                'salary_lock' => ["Salary for {$empName} for {$period['month_year']} is already finalized and closed. It cannot be regenerated."]
            ]);
        }
    }

    /**
     * Mark a salary record as closed and locked.
     *
     * @param int $employeeId
     * @param string|int $month
     * @param string|int|null $year
     * @param int|null $closedBy User ID who finalized the salary
     * @return array
     * @throws ValidationException
     */
    public function closeSalary(int $employeeId, $month, $year = null, ?int $closedBy = null): array
    {
        $period = self::normalizePeriod($month, $year);
        $closedBy = $closedBy ?: auth()->id();

        return DB::transaction(function () use ($employeeId, $period, $closedBy) {
            $payslip = Payslip::where('employee_id', $employeeId)
                ->where('month_year', $period['month_year'])
                ->lockForUpdate()
                ->first();

            if (!$payslip) {
                throw ValidationException::withMessages([
                    'salary' => ["No generated salary record found for Employee #{$employeeId} for {$period['month_year']} to close."]
                ]);
            }

            if ($payslip->is_closed == 1 || $payslip->status === 'CLOSED') {
                return [
                    'success'    => true,
                    'already'    => true,
                    'message'    => "Salary for Employee #{$employeeId} for {$period['month_year']} was already closed.",
                    'payslip_id' => $payslip->id,
                ];
            }

            $payslip->update([
                'is_closed' => 1,
                'status'    => 'CLOSED',
                'closed_at' => Carbon::now(),
                'closed_by' => $closedBy,
            ]);

            return [
                'success'    => true,
                'already'    => false,
                'message'    => "Salary for Employee #{$employeeId} for {$period['month_year']} closed successfully.",
                'payslip_id' => $payslip->id,
            ];
        });
    }

    /**
     * Generate or regenerate salary for an employee.
     * Delegates to PayrollController::generateSalary.
     *
     * @param int $employeeId
     * @param string|int $month
     * @param string|int|null $year
     * @return mixed
     */
    public function generateSalary(int $employeeId, $month, $year = null)
    {
        return app(\App\Http\Controllers\PayrollController::class)->generateSalary($employeeId, $month, $year);
    }

    /**
     * Close multiple payslips by IDs within a database transaction.
     *
     * @param array $payslipIds
     * @param int|null $closedBy
     * @return int Count of closed payslips
     */
    public function closeMultipleByIds(array $payslipIds, ?int $closedBy = null): int
    {
        if (empty($payslipIds)) {
            return 0;
        }

        $closedBy = $closedBy ?: auth()->id();
        $now = Carbon::now();

        return DB::transaction(function () use ($payslipIds, $closedBy, $now) {
            return DB::table('payslips')
                ->whereIn('id', $payslipIds)
                ->where(function ($q) {
                    $q->where('is_closed', '!=', 1)
                      ->orWhereNull('is_closed');
                })
                ->update([
                    'is_closed'  => 1,
                    'status'     => 'CLOSED',
                    'closed_at'  => $now,
                    'closed_by'  => $closedBy,
                    'updated_at' => $now,
                ]);
        });
    }

    /**
     * Check if attendance can be modified for an employee and date.
     * Attendance is frozen if attendance is checked/closed OR if the salary for that month is already closed.
     *
     * @param int $employeeId
     * @param mixed $date
     * @return bool
     */
    public static function isAttendanceModifiable(int $employeeId, $date): bool
    {
        $carbon = $date instanceof Carbon ? $date : Carbon::parse($date);

        // Check if attendance is closed
        $isAttendanceClosed = DB::table('attendances')
            ->where('employee_id', $employeeId)
            ->whereYear('attendance_date', $carbon->year)
            ->whereMonth('attendance_date', $carbon->month)
            ->where('Is_checked', 1)
            ->exists();

        if ($isAttendanceClosed) {
            return false;
        }

        // Check if salary for that month is closed
        if (self::isSalaryLocked($employeeId, $carbon->format('F Y'))) {
            return false;
        }

        return true;
    }
}
