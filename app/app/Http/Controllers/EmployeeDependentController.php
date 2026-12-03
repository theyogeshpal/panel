<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use App\Models\EmployeeDependent;
use Illuminate\Support\Facades\Validator;

class EmployeeDependentController extends Controller
{
    /**
     * Store Employee Dependent Data
     */
    public function saveEmployeeDependent(Employee $employee, Request $request)
    {
        // Validation rules
        $validate = Validator::make($request->all(), [
            'dependent_name' => 'required|string|max:255',
            'dependent_gender' => 'required|in:Male,Female,Other',
            'dependent_relation' => 'required|in:Father,Mother,Spouse,Son,Daughter,Other',
            'dob' => 'required|date',
            'is_dependent' => 'boolean|nullable',
            'working_pensioner' => 'nullable|in:Yes,No',
            'income_per_annum' => 'nullable|numeric',
            'address' => 'nullable|string',
            'city' => 'nullable|string|max:255',
            'district' => 'nullable|string|max:255',
            'state' => 'nullable|string|max:255',
            'zip_code' => 'nullable|numeric|digits:6',
            'mobile_no' => 'nullable|numeric|digits:10',
            'telephone_no' => 'nullable|numeric|digits:10|',
        ]);

        if ($validate->fails()) {
            return response()->json(['error' => $validate->errors()->all()]);
        }

        $validate = [];
        $validate['employee_id'] = $employee->id;
        $validate['dependent_name'] = $request->dependent_name;
        $validate['gender'] = $request->dependent_gender;
        $validate['relation'] = $request->dependent_relation;
        $validate['dob'] = $request->dob;
        $validate['is_dependent'] = isset($request->is_dependent) ? $request->is_dependent : null;
        $validate['working_pensioner'] = isset($request->working_pensioner) ? $request->working_pensioner : null;
        $validate['income_per_annum'] = $request->income_per_annum;
        $validate['address'] = $request->address;
        $validate['city'] = $request->city;
        $validate['district'] = $request->district;
        $validate['state'] = $request->state;
        $validate['zip_code'] = $request->zip_code;
        $validate['mobile_no'] = $request->mobile_no;
        $validate['telephone_no'] = $request->telephone_no;


        $dependent = EmployeeDependent::where('employee_id', $employee->id)->first();

        if ($dependent) {
            $dependent->update($validate);
            return response()->json(['success' => 'Dependent Updated Successfully']);
        } else {
            EmployeeDependent::create($validate);
            return response()->json(['success' => 'Dependent Saved Successfully']);
        }

        // return response()->json(['success' => 'Employee dependent details saved successfully!']);
    }
}
