<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeWitness;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class EmployeeWitnessController extends Controller
{

	/**
	 * Display a listing of the resource.
	 *
	 * @param Employee $employee
	 * @return \Illuminate\Http\Response
	 * @throws \Exception
	 */
	public function show(Employee $employee)
	{
		$logged_user = auth()->user();
		$employee_id = $employee->id;

		if ($logged_user->can('view-details-employee') || $logged_user->id == $employee_id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			if (request()->ajax())
			{

				return datatables()->of(EmployeeWitness::where('employee_id', $employee->id)->get())
					->setRowId(function ($witness)
					{
						return $witness->id;
					})
					->addColumn('action', function ($data) use ($logged_user,$employee_id)
					{
						if ($logged_user->can('store-details-employee') || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3)
						{
						$button = '<button type="button" name="edit" id="' . $data->id . '" class="witness_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						$button .= '&nbsp;&nbsp;';
						$button .= '<button type="button" name="delete" id="' . $data->id . '" class="witness_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';

						return $button;
						}
						else
						{
							return '';
						}
					})
					->rawColumns(['action'])
					->make(true);
			}
		}

		// The gate above can fail (wrong role, or someone else's record). Falling off the
		// end returned null => an EMPTY HTTP 200, which DataTables renders as
		// "No data available" with no reason shown. Return a real 403 instead.
		return response()->json(['error' => __('You are not authorized')], 403);
	}

	/**
	 * @param Request $request
	 * @param $employee
	 * @return \Illuminate\Http\JsonResponse|void
	 */
	public function store(Request $request, $employee)
	{
		$logged_user = auth()->user();
		if ($logged_user->can('store-details-employee')||$logged_user->id==$employee || auth()->user()->role_users_id == 3)
		{
			$validator = Validator::make($request->only( 
				'name',
				'mobile_no',
				'address',
				'aadhar_no',
				'aadhar_upload',
				),
				[
					'name' => 'required',
					'mobile_no' => 'required|numeric|digits:10',
					'address' => 'required',
					'aadhar_no' => 'required|numeric|digits:12',
					'aadhar_upload' => 'required',
				]

			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];

			if ($request->hasFile('aadhar_upload')) {

				$destinationPath = public_path('uploads/witnesses');

				if (!file_exists($destinationPath)) {
					mkdir($destinationPath);
				}
				$fileName = time() . '_' . $request->aadhar_upload->getClientOriginalName();
				$request->aadhar_upload->move($destinationPath, $fileName);

				$data['aadhar_upload'] = $fileName;
			}

			$data['employee_id'] =  $employee;
			$data['name'] =  $request->name;
			$data['mobile_no'] =  $request->mobile_no;
			$data['address'] =  $request->address;
			$data['aadhar_no'] =  $request->aadhar_no;


			EmployeeWitness::create($data);

			return response()->json(['success' => __('Data is successfully added')]);
		}

		return abort('403', __('You are not authorized'));

	}

	public function edit($id)
	{
		// dd($id);
		if(request()->ajax())
		{
			$data = EmployeeWitness::findOrFail($id);
			return response()->json(['data' => $data]);
		}
	}

	public function update(Request $request)
	{
		// dd($request->all());
		$id = $request->hidden_id;
		$logged_user = auth()->user();
		if ($logged_user->can('modify-details-employee')||$logged_user->id==$id || auth()->user()->role_users_id == 3)
		{
			$validator = Validator::make($request->only( 
				'name',
				'mobile_no',
				'address',
				'aadhar_no',
				'aadhar_upload',
			),
				[
					'name' => 'required',
					'mobile_no' => 'required|numeric|digits:10',
					'address' => 'required',
					'aadhar_no' => 'required|numeric|digits:12',
					'aadhar_upload' => 'nullable|file',
				]
			);

			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}


			$data = [];

			

			if ($request->hasFile('aadhar_upload')) {
				$witness = EmployeeWitness::find($id);
				if ($witness->aadhar_upload && file_exists(public_path('uploads/witnesses/' . $witness->aadhar_upload))) {
					unlink(public_path('uploads/witnesses/' . $witness->aadhar_upload));
				}
				$fileName = time() . '_' . $request->aadhar_upload->getClientOriginalName();
				$request->aadhar_upload->move(public_path('uploads/witnesses'), $fileName);
				$data['aadhar_upload'] = $fileName;
			}

			$data['name'] =  $request->name;
			$data['mobile_no'] =  $request->mobile_no;
			$data['address'] =  $request->address;
			$data['aadhar_no'] =  $request->aadhar_no;

			EmployeeWitness::whereId($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else
		{

			return response()->json(['error' => __('You are not authorized')], 403);
		}
	}

	/**
	 * Remove the specified resource from storage.
	 *
	 * @param int $id
	 * @return \Illuminate\Http\Response
	 */
	public function destroy($id)
	{
		$logged_user = auth()->user();
		if ($logged_user->can('modify-details-employee')||$logged_user->id==$id || auth()->user()->role_users_id == 3)
		{
			EmployeeWitness::whereId($id)->delete();
			return response()->json(['success' => __('Data is successfully deleted')]);
		}

		return response()->json(['error' => __('You are not authorized')], 403);
	}

}
