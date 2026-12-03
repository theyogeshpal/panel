<?php

namespace App\Http\Controllers;

use App\Models\EmployeeLeaveTypeDetail;
use Illuminate\Http\Request;

class EmployeeLeaveTypeDetailController extends Controller
{
    public function index($employee)
    {
        if (request()->ajax()) {
            $employeeLeaveTypeDetail = EmployeeLeaveTypeDetail::where('employee_id', $employee)->first();
    
            $data = [];
    
            if ($employeeLeaveTypeDetail) {
                // Decode only one serialized field which contains both allocated and remaining days
                $leaveTypes = @unserialize($employeeLeaveTypeDetail->leave_type_detail) ?: [];
    
                foreach ($leaveTypes as $leave) {
                    $data[] = [
                        'leave_type_id' => $leave['leave_type_id'] ?? null,
                        'leave_type' => $leave['leave_type'] ?? '',
                        'allocated_day' => (int)($leave['allocated_day'] ?? 0),
                        'remaining_allocated_day' => (int)($leave['remaining_allocated_day'] ?? 0),
                    ];
                }
            }
    
            return datatables()->of($data)
                ->setRowId(fn($row) => $row['leave_type_id'])
                ->addColumn('leave_type', fn($row) => $row['leave_type'])
                ->addColumn('allocated_day', fn($row) => $row['allocated_day'])
                ->addColumn('remaining', fn($row) => $row['remaining_allocated_day'])
                ->make(true);
        }
    }
    

}
