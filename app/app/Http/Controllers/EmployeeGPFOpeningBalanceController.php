<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use App\Models\Employee;
use App\Models\EmployeePensionGPF;

class EmployeeGPFOpeningBalanceController extends Controller
{
    public function getopening_balance(Employee $employee)
    {
        $gpf_opening_balance = EmployeePensionGPF::where('employee_id', $employee->id)->first();

        return response()->json([
            'data' => [
                'opening_balance' => $gpf_opening_balance ? $gpf_opening_balance->opening_balance : null
            ]
        ]);
    }

    public function storeopening_balance(Request $request, Employee $employee)
    {
        try {
            $validator = Validator::make($request->only('opening_balance'), [
                'opening_balance' => 'required|numeric',
            ]);

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()], 422);
            }

            $existingRecord = EmployeePensionGPF::where('employee_id', $employee->id)
                ->orderBy('id', 'desc')
                ->first();

            $acc_no_gpf = $existingRecord->acc_no_gpf ?? $employee->acc_no_gpf ?? null;

            // If account number missing, send JSON error (not redirect)
            if (empty($acc_no_gpf)) {
                return response()->json([
                    'errors' => ['Please fill the GPF Account Number first.']
                ], 422);
            }

            // Create or update the GPF record
            $gpf_opening_balance = EmployeePensionGPF::updateOrCreate(
                ['employee_id' => $employee->id],
                ['opening_balance' => $request->opening_balance]
            );

            return response()->json([
                'success' => 'GPF opening balance saved successfully.',
                'data' => [
                    'opening_balance' => $gpf_opening_balance->opening_balance
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Error storing GPF opening balance: ' . $e->getMessage());
            return response()->json(['errors' => ['Something went wrong!']], 500);
        }
    }
}
