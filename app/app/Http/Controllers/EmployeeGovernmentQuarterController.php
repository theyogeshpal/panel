<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeGovernmentQuarter;
use App\Models\status;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use App\Models\HouseType; // make sure this is added at the top
// use Illuminate\Support\Facades\Gate;
// use Illuminate\Foundation\Auth\Access\Authorizable;


class EmployeeGovernmentQuarterController extends Controller
{
	// public function show(Employee $employee)
	// {
	// 	// dd(EmployeeGovernmentQuarter::where('employee_id', $employee->id)->get());
	// 	$logged_user = auth()->user();
	// 	$employee_id = $employee->id;

	// 	if ($logged_user->can('view-details-employee') || $logged_user->id == $employee_id) {
	// 		if (request()->ajax()) {

	// 			EmployeeGovernmentQuarter::where('employee_id', $employee->id)->get();
	// 			return datatables()->of(EmployeeGovernmentQuarter::where('employee_id', $employee->id)->get())
	// 				->setRowId(function ($government_quarter) {
	// 					return $government_quarter->id;
	// 				})
	// 				->addColumn('edit_button', function ($data) {
	// 					return $data->edit_button;
	// 				})
	// 				->addColumn('action', function ($data) use ($logged_user, $employee_id) {
	// 					if ($logged_user->can('modify-details-employee') || $logged_user->id == $employee_id) {
	// 						// $button = '';


	// 						if ($data->status == 1  || strtolower($data->status) == 'active') {


	// 							$button = '<button type="button" name="edit" id="' . $data->id . '" class="bank_account_edit government_quarter_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
	// 							$button .= '&nbsp;&nbsp;';
	// 							$button .= '<button type="button" name="delete" id="' . $data->id . '" class="government_quarter_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
	// 						} else {
	// 							$button = '';
	// 						}
	// 						// $button .= $data->edit_button;

	// 						return $button;
	// 					} else {
	// 						return '';
	// 					}
	// 				})
	// 				->rawColumns(['action', 'edit_button'])
	// 				->make(true);
	// 				// dd($house);
	// 		}
	// 	}
	// }


	public function show(Employee $employee)
	{
		$logged_user = auth()->user();
		$employee_id = $employee->id;

		if ($logged_user->can('view-details-employee') || $logged_user->id == $employee_id || auth()->user()->role_users_id == 3) {
			if (request()->ajax()) {
				// EmployeeGovernmentQuarter::where('employee_id', $employee->id)->get();

				// ✅ Sahi yeh hai:
				$data = EmployeeGovernmentQuarter::where('employee_id', $employee->id)->get();

				return datatables()->of($data)
					->setRowId(function ($government_quarter) {
						return $government_quarter->id;
					})
					->addColumn('edit_button', function ($data) {
						return $data->edit_button;
					})
					->addColumn('action', function ($data) use ($logged_user, $employee_id) {
						if ($logged_user->can('modify-details-employee') || $logged_user->id == $employee_id || auth()->user()->role_users_id == 3) {
							$button = '<button type="button" name="edit" id="' . $data->id . '" class="bank_account_edit government_quarter_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
							$button .= '&nbsp;&nbsp;';
							$button .= '<button type="button" name="delete" id="' . $data->id . '" class="government_quarter_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
							return $button;
						} else {
							return '';
						}
					})					
					->rawColumns(['action', 'edit_button'])
					->make(true);
			}
		}
	}


	public function store(Request $request, $employee)
	{
		$logged_user = auth()->user();
		if ($logged_user->can('store-details-employee') || $logged_user->id == $employee || auth()->user()->role_users_id == 3) {
			$validator = Validator::make(
				$request->only('house_id', 'house_type', 'house_cost', 'remarks', 'status','water_charge','accomodation_charge'),
				[
					'house_type' => 'required',
					'house_cost' => 'nullable',
					'water_charge' => 'nullable',
					'accomodation_charge' => 'nullable',
					// 'remarks' => 'nullable',
					// 'status' => 'nullable|in:0,1',
				]
			);


			if ($validator->fails()) {
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			// EmployeeGovernmentQuarter::where('employee_id', $employee)->update(['status' => 0]);
			EmployeeGovernmentQuarter::where('employee_id', $employee);

			$data = [];

			$data['employee_id'] = $employee;
			$data['house_id'] =  $request->house_id;
			$data['house_type'] =  $request->house_type;
			$data['house_cost'] =  $request->house_cost;
			$data['water_charge'] =  $request->water_charge;
			$data['accomodation_charge'] =  $request->accomodation_charge;
			$data['remarks'] =  $request->remarks;
			// $data['status'] =  $request->status;
			// $data['status'] = $data['status'] ?? 1;

			EmployeeGovernmentQuarter::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		} else {
			return response()->json(['success' => __('You are not authorized')]);
		}
	}

	public function edit($id)
	{
		if (request()->ajax()) {
			$data = EmployeeGovernmentQuarter::findOrFail($id);

			return response()->json(['data' => $data]);
		}
	}

	public function update(Request $request, $employee)
	{
		$id = $request->hidden_id;
		$logged_user = auth()->user();
		if ($logged_user->can('modify-details-employee') || $logged_user->id == $id || auth()->user()->role_users_id == 3) {

			$validator = Validator::make(
				$request->only('house_id', 'house_type', 'house_cost', 'remarks', 'status','water_charge','accomodation_charge'),
				[

					'house_id' => 'required',
					'house_type' => 'required',
					'house_cost' => 'nullable',
					'water_charge' => 'nullable',
					'accomodation_charge' => 'nullable',
					'remarks' => 'nullable',
					// 'status' => 'nullable|in:0,1',

				]
			);

			if ($validator->fails()) {
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];

			$data['employee_id'] = $employee;
			$data['house_id'] =  $request->house_id;
			$data['house_type'] =  $request->house_type;
			$data['house_cost'] =  $request->house_cost;
			$data['water_charge'] =  $request->water_charge;
			$data['accomodation_charge'] =  $request->accomodation_charge;
			$data['remarks'] = $request->remarks;
			// $data['status'] =  $request->status;

			EmployeeGovernmentQuarter::whereId($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else {

			return response()->json(['success' => __('You are not authorized')]);
		}
	}

	public function destroy($id)
	{
		$logged_user = auth()->user();
		if ($logged_user->can('modify-details-employee') || $logged_user->id == $id || auth()->user()->role_users_id == 3) {
			EmployeeGovernmentQuarter::whereId($id)->delete();
			return response()->json(['success' => __('Data is successfully deleted')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}



	public function someViewLoader(Employee $employee)
	{
		$house = DB::table('house_types')->get(); // ya jo bhi query hai
		// dd($house);

		return view('view-details-employee', compact('employee', 'house'));
	}
}
