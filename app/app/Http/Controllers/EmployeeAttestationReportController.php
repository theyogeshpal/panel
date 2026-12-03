<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeAttestationReport;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class EmployeeAttestationReportController extends Controller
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

		if ($logged_user->can('view-details-employee') || auth()->user()->role_users_id == 3)
		{
			if (request()->ajax())
			{

				return datatables()->of(EmployeeAttestationReport::where('employee_id', $employee->id)->get())
					->setRowId(function ($attestation)
					{
						return $attestation->id;
					})
					->addColumn('action', function ($data) use ($logged_user,$employee_id)
					{
						// if ($logged_user->can('modify-details-employee')||$logged_user->id==$employee_id || auth()->user()->role_users_id == 3)
						// {
						$button = '<button type="button" name="edit" id="' . $data->id . '" class="attestation_edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						$button .= '&nbsp;&nbsp;';
						$button .= '<button type="button" name="delete" id="' . $data->id . '" class="attestation_delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';

						return $button;
						// }
						// else
						// {
						// 	return '';
						// }
					})
					->rawColumns(['action'])
					->make(true);
			}
		}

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
				    'document_upload',
				),
				[
					'document_upload' => 'required',
				]

			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];

			if ($request->hasFile('document_upload')) {

				$destinationPath = public_path('uploads/attestations');

				if (!file_exists($destinationPath)) {
					mkdir($destinationPath);
				}
				$fileName = time() . '_' . $request->document_upload->getClientOriginalName();
				$request->document_upload->move($destinationPath, $fileName);

				$data['document_upload'] = $fileName;
			}

			$data['employee_id'] =  $employee;
			$data['approved_by'] =  auth()->user()->id;
        	$data['approved_date'] =  now();
			$data['status'] =  1;


			EmployeeAttestationReport::create($data);

			return response()->json(['success' => __('Data is successfully added')]);
		}

		return abort('403', __('You are not authorized'));

	}

	public function edit($id)
	{
		// dd($id);
		if(request()->ajax())
		{
			$data = EmployeeAttestationReport::findOrFail($id);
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
				'document_upload',
			),
				[
					'document_upload' => 'required',
				]
			);

			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}


			$data = [];

			

			if ($request->hasFile('document_upload')) {
				$attestation = EmployeeAttestationReport::find($id);
				if ($attestation->document_upload && file_exists(public_path('uploads/attestations/' . $attestation->document_upload))) {
					unlink(public_path('uploads/attestations/' . $attestation->document_upload));
				}
				$fileName = time() . '_' . $request->document_upload->getClientOriginalName();
				$request->document_upload->move(public_path('uploads/attestations'), $fileName);
				$data['document_upload'] = $fileName;
			}

			$data['approved_by'] =  auth()->user()->id;
        	$data['approved_date'] =  now();
			$data['status'] =  1;

			EmployeeAttestationReport::whereId($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else
		{

			return response()->json(['success' => __('You are not authorized')]);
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
			EmployeeAttestationReport::whereId($id)->delete();
			return response()->json(['success' => __('Data is successfully deleted')]);
		}

		return response()->json(['success' => __('You are not authorized')]);
	}

}
