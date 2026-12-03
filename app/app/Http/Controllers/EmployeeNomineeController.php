<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeNominee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EmployeeNomineeController extends Controller
{

	// public function show(Employee $employee)
	// {
	// 	$logged_user = auth()->user();
	// 	$employee_id = $employee->id;

	// 	if ($logged_user->can('view-details-employee')||$logged_user->id==$employee_id)
	// 	{
	// 		if (request()->ajax())
	// 		{


	// 			return datatables()->of(EmployeeNominee::where('employee_id', $employee->id)->get())
	// 				->setRowId(function ($bank_account)
	// 				{
	// 					return $bank_account->id;
	// 				})
	// 				->addColumn('action', function ($data) use ($logged_user,$employee_id)
	// 				{
	// 					if ($logged_user->can('modify-details-employee')||$logged_user->id==$employee_id)
	// 					{
	// 						$button = '<button type="button" name="edit" id="' . $data->id . '" class="nominee_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
	// 						$button .= '&nbsp;&nbsp;';
	// 						$button .= '<button type="button" name="delete" id="' . $data->id . '" class="nominee_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';

	// 						return $button;
	// 					}
	// 					else
	// 					{
	// 						return '';
	// 					}
	// 				})
	// 				->rawColumns(['action'])
	// 				->make(true);

	// 		}
	// 	}
	// }

	// public function store(Request $request,$employee)
	// {
	// 	$logged_user = auth()->user();
	// 	if ($logged_user->can('store-details-employee')||$logged_user->id==$employee)
	// 	{
	// 		$validator = Validator::make($request->only( 'nominee_name','nominee_gender','nominee_relation',
	// 			'aadhaar_number','pan_number','epic_no','dob','mobile_no'),
	// 			[
	// 				'nominee_name' => 'required',
	// 				'nominee_gender' =>'required',
	// 				'nominee_relation' =>'required',
	// 				'aadhaar_number' =>'required',
	// 				'pan_number' => 'required',
	// 				'epic_no' => 'required',
	// 				'dob' => 'required',
	// 				'mobile_no' => 'required',
	// 			]
	// 		);


	// 		if ($validator->fails())
	// 		{
	// 			return response()->json(['errors' => $validator->errors()->all()]);
	// 		}


	// 		$data = [];

	// 		$data['nominee_name'] =  $request->nominee_name;
	// 		// $data['gender'] = $employee;
	// 		$data['gender'] = $request->nominee_gender;
	// 		$data['relation'] = $request->nominee_relation;
	// 		$data['aadhar_number'] = $request->aadhaar_number;
	// 		$data['pan_no'] = $request->pan_number;
	// 		$data['epic_no'] = $request->epic_no;
	// 		$data['dob'] = $request->dob;
	// 		$data['mobile_no'] = $request->mobile_no;

	// 		EmployeeNominee::create($data);

	// 		return response()->json(['success' => __('Data Added successfully.')]);
	// 	}

	// 	return response()->json(['success' => __('You are not authorized')]);

	// }

	// public function edit($id)
	// {
	// 	if(request()->ajax())
	// 	{
	// 		$data = EmployeeNominee::findOrFail($id);

	// 		return response()->json(['data' => $data]);
	// 	}
	// }

// 	public function update(Request $request)
// 	{
// 		$id = $request->hidden_id;
// 		$logged_user = auth()->user();
// 		if ($logged_user->can('modify-details-employee')||$logged_user->id==$id)
// 		{

// 			$validator = Validator::make($request->only( 'nominee_name','nominee_gender','nominee_relation','aadhaar_number','pan_number','epic_no','dob','mobile_no'),
// 				[
// 					'nominee_name' => 'required',
// 					'nominee_gender' =>'required',
// 					'nominee_relation' =>'required',
// 					'aadhaar_number' =>'required',
// 					'pan_number' => 'required',
// 					'epic_no' => 'required',
// 					'dob' => 'required',
// 					'mobile_no' => 'required',
// 				]
// //				,
// //				[
// //					'account_title.required' => 'Account Title can not be empty',
// //					'account_number.required' => 'Account Number can not be empty',
// //					'bank_name.required' => 'Bank Name can not be empty',
// //					'bank_branch.required' => 'Bank Branch can not be empty',
// //					'bank_code.required' => 'Bank Code can not be empty',
// //				]
// 			);


// 			if ($validator->fails())
// 			{
// 				return response()->json(['errors' => $validator->errors()->all()]);
// 			}


// 			$data = [];

//             $data['nominee_name'] =  $request->nominee_name;
// 			// $data['gender'] = $employee;
// 			$data['gender'] = $request->nominee_gender;
// 			$data['relation'] = $request->nominee_relation;
// 			$data['aadhar_number'] = $request->aadhaar_number;
// 			$data['pan_no'] = $request->pan_number;
// 			$data['epic_no'] = $request->epic_no;
// 			$data['dob'] = $request->dob;
// 			$data['mobile_no'] = $request->mobile_no;

// 			EmployeeNominee::whereId($id)->update($data);

// 			return response()->json(['success' => __('Data is successfully updated')]);
// 		} else
// 		{

// 			return response()->json(['success' => __('You are not authorized')]);
// 		}
// 	}

	/**
	 * Remove the specified resource from storage.
	 *
	 * @param int $id
	 * @return \Illuminate\Http\Response
	 */
	// public function destroy($id)
	// {
	// 	$logged_user = auth()->user();
	// 	if ($logged_user->can('modify-details-employee')||$logged_user->id==$id)
	// 	{
	// 		EmployeeNominee::whereId($id)->delete();
	// 		return response()->json(['success' => __('Data is successfully deleted')]);

	// 	}

	// 	return response()->json(['success' => __('You are not authorized')]);
	// }

}
