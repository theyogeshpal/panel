<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

use App\Models\Employee;
use App\Models\EmployeePensionGPF;


class EmployeePensionGPFController extends Controller
{
    public function getGPF(Employee $employee)
    {
        $gpf = EmployeePensionGPF::where('employee_id', $employee->id)->first();

        return response()->json([
            'data' => ['acc_no_gpf' => $gpf ? $gpf->acc_no_gpf : null]
        ]);
    }


    public function storeGPF(Request $request, Employee $employee)
    {
        try {

            $validator = Validator::make($request->only('gpf_number'), [
                'gpf_number' => 'required',
            ]);

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()], 422);
            }

            $existing = EmployeePensionGPF::where('acc_no_gpf', $request->gpf_number)
                ->where('employee_id', $employee->id)
                ->first();

            if ($existing) {
                return response()->json(['error' => 'This GPF number already exists for this employee.'], 422);
            }

            $gpf = EmployeePensionGPF::create([
                'acc_no_gpf' => $request->gpf_number,
                'employee_id' => $employee->id,
            ]);

            // Optionally store in employees table
            $employee->update([
                'acc_no_gpf' => $request->gpf_number
            ]);

            return response()->json([
                'success' => 'GPF added successfully.',
                'data' => ['acc_no_gpf' => $gpf->acc_no_gpf]
            ]);
        } catch (\Exception $e) {
            Log::error('Error storing GPF: ' . $e->getMessage());
            return response()->json(['error' => 'Something went wrong!'], 500);
        }
    }
}
