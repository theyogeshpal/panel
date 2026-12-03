<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeePensionScheme;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class EmployeePensionSchemeController extends Controller
{
    public function getNPS(Employee $employee)
    {
        $nps = EmployeePensionScheme::where('employee_id', $employee->id)->first();

        return response()->json([
            'data' => $nps ? ['acc_no' => $nps->acc_no] : null,
            'date_of_birth' => $employee->date_of_birth, // 👈 DOB add kiya
        ]);
    }



    public function storeNPS(Request $request, Employee $employee)
    {
        try {
            $validator = Validator::make($request->only(['nps_number']), [
                'nps_number' => 'required|string|max:50',
            ]);

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()], 422);
            }

            // ✅ Fixed contribution values
            $employee_contribution = 10;
            $employer_contribution = 14;

            // ✅ Check if record exists
            $nps = EmployeePensionScheme::where('employee_id', $employee->id)->first();

            if ($nps) {
                // Update the existing NPS record
                $nps->update([
                    'acc_no' => $request->nps_number,
                    'Employee_contribution' => $employee_contribution,
                    'Employer_contribution' => $employer_contribution,
                ]);
                $message = "Data updated successfully.";
            } else {
                // Create a new NPS record
                $nps = EmployeePensionScheme::create([
                    'employee_id' => $employee->id,
                    'acc_no' => $request->nps_number,
                    'Employee_contribution' => $employee_contribution,
                    'Employer_contribution' => $employer_contribution,
                ]);
                $message = "Data added successfully.";
            }

            return response()->json([
                'success' => $message,
                'data' => $nps // Return the saved NPS data
            ]);
        } catch (\Exception $e) {
            Log::error('Error storing/updating NPS:', ['message' => $e->getMessage()]);
            return response()->json(['error' => 'Something went wrong!'], 500);
        }
    }
}
