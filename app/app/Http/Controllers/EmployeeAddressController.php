<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Schema;
use App\Models\EmployeeAddress;

class EmployeeAddressController extends Controller
{
    public function saveEmployeeAddress(Employee $employee, Request $request)
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['errors' => ['Unauthorized']], 401);
        }

        $canEdit = $user->id == $employee->id ||
                   $user->role_users_id == 1 ||
                   $user->role_users_id == 3 ||
                   $user->can('store-details-employee') ||
                   $user->can('modify-details-employee');

        if (!$canEdit) {
            return response()->json(['errors' => ['You do not have permission to edit this address.']], 403);
        }

        $input = $request->all();
        // Convert blank zip codes to null so numeric/digits validation doesn't fail on optional field
        if (isset($input['temp_zip_code']) && trim((string)$input['temp_zip_code']) === '') {
            $input['temp_zip_code'] = null;
        }

        $validator = Validator::make($input, [
            'correspond_address'   => 'required',
            'correspond_city'      => 'required',
            'correspond_state'     => 'required',
            'correspond_zip_code'  => 'required|digits:6|numeric',
            'correspond_country'   => 'required',

            'pres_address'         => 'required',
            'pres_city'            => 'required',
            'pres_state'           => 'required',
            'pres_zip_code'        => 'required|digits:6|numeric',
            'pres_country'         => 'required',

            'same_as'              => 'nullable',
            'temp_address'         => 'nullable',
            'temp_city'            => 'nullable',
            'temp_state'           => 'nullable',
            'temp_zip_code'        => 'nullable|digits:6|numeric',
            'temp_country'         => 'nullable',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $isSameAs = ($request->same_as === 'on' || $request->same_as === '1' || $request->same_as === true || $request->same_as === 1) ? 1 : 0;

        $saveData = [
            'employee_id'          => $employee->id,

            'correspond_address'   => $request->correspond_address,
            'correspond_city'      => $request->correspond_city,
            'correspond_state'     => $request->correspond_state,
            'correspond_zip_code'  => $request->correspond_zip_code,
            'correspond_country'   => $request->correspond_country,

            'pres_address'         => $request->pres_address,
            'pres_city'            => $request->pres_city,
            'pres_state'           => $request->pres_state,
            'pres_zip_code'        => $request->pres_zip_code,
            'pres_country'         => $request->pres_country,

            'temp_address'         => $request->temp_address ?? null,
            'temp_city'            => $request->temp_city ?? null,
            'temp_state'           => $request->temp_state ?? null,
            'temp_zip_code'        => $request->temp_zip_code ?: null,
            'temp_country'         => $request->temp_country ?? null,

            'same_as'              => $isSameAs,
        ];

        // Sanitize columns against DB table schema for complete live server safety
        if (Schema::hasTable('employee_address')) {
            $tableColumns = Schema::getColumnListing('employee_address');
            if (!empty($tableColumns)) {
                $saveData = array_intersect_key($saveData, array_flip($tableColumns));
            }
        }

        $isSaved = EmployeeAddress::where('employee_id', $employee->id)->first();

        if ($isSaved) {
            $isSaved->update($saveData);
            return response()->json(['success' => 'Address Updated Successfully']);
        } else {
            EmployeeAddress::create($saveData);
            return response()->json(['success' => 'Address Saved Successfully']);
        }
    }
    // public function getEmployeeAddress(Request $request)
    // {
    //     $employeeId = $request->employee_id;
    //     $address = EmployeeAddress::where('employee_id', $employeeId)->first();

    //     if ($address) {
    //         return response()->json(['success' => true, 'data' => $address]);
    //     } else {
    //         return response()->json(['success' => false, 'message' => 'Address not found']);
    //     }
    // }
}
