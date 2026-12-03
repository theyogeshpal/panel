<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeBankAccount;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EmployeeBankAccountController extends Controller
{
	public function show(Employee $employee)
	{
		$logged_user = auth()->user();
		$employee_id = $employee->id;

		if ($logged_user->can('view-details-employee') || $logged_user->id == $employee_id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			if (request()->ajax())
			{
				return datatables()->of(EmployeeBankAccount::where('employee_id', $employee->id)->get())
					->setRowId(function ($bank_account)
					{
						return $bank_account->id;
					})
					->addColumn('action', function ($data) use ($logged_user, $employee_id)
					{
						if ($logged_user->can('store-details-employee') || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3)
						{
							$button = '<button type="button" name="edit" id="' . $data->id . '" class="bank_account_edit btn btn-primary btn-sm" title="Edit"><i class="dripicons-pencil"></i></button>';
							$button .= '&nbsp;&nbsp;';
							$button .= '<button type="button" name="delete" id="' . $data->id . '" class="bank_account_delete btn btn-danger btn-sm" title="Delete"><i class="dripicons-trash"></i></button>';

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
	

	public function store(Request $request, $employee)
	{
		$logged_user = auth()->user();
		if ($logged_user->can('store-details-employee') || $logged_user->id == $employee || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			$validator = Validator::make($request->only('account_holder_name', 'account_number', 'bank_name',
				'bank_code', 'branch_address', 'branch_city', 'branch_state', 'branch_country'),
				[
					'account_number' => 'required',
					'bank_name' => 'required',
					'bank_code' => 'required',
					'branch_address' => 'required',
					'branch_city' => 'required',
					'branch_state' => 'required',
					'branch_country' => 'required',
				]
			);

			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];
			$data['account_holder_name'] = $request->account_holder_name;
			$data['employee_id'] = $employee;
			$data['account_number'] = $request->account_number;
			$data['bank_name'] = $request->bank_name;
			$data['bank_code'] = $request->bank_code;
			$data['branch_address'] = $request->branch_address;
			$data['branch_city'] = $request->branch_city;
			$data['branch_state'] = $request->branch_state;
			$data['branch_country'] = $request->branch_country;

			EmployeeBankAccount::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return response()->json(['error' => __('You are not authorized')]);
	}

	public function edit($id)
	{
		if(request()->ajax())
		{
			$data = EmployeeBankAccount::findOrFail($id);

			return response()->json(['data' => $data]);
		}
	}

	public function update(Request $request)
	{
		$id = $request->hidden_id;
		$account = EmployeeBankAccount::findOrFail($id);
		$logged_user = auth()->user();

		if ($logged_user->can('modify-details-employee') || $logged_user->id == $account->employee_id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			$validator = Validator::make($request->only('account_holder_name', 'account_number', 'bank_name',
				'bank_code', 'branch_address', 'branch_city', 'branch_state', 'branch_country'),
				[
					'account_number' => 'required',
					'bank_name' => 'required',
					'bank_code' => 'required',
					'branch_address' => 'required',
					'branch_city' => 'required',
					'branch_state' => 'required',
					'branch_country' => 'required',
				]
			);

			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];
			if ($request->filled('account_holder_name')) {
				$data['account_holder_name'] = $request->account_holder_name;
			}
			$data['account_number'] = $request->account_number;
			$data['bank_name'] = $request->bank_name;
			$data['bank_code'] = $request->bank_code;
			$data['branch_address'] = $request->branch_address;
			$data['branch_city'] = $request->branch_city;
			$data['branch_state'] = $request->branch_state;
			$data['branch_country'] = $request->branch_country;

			$account->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else
		{
			return response()->json(['error' => __('You are not authorized')]);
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
		$account = EmployeeBankAccount::findOrFail($id);
		$logged_user = auth()->user();

		if ($logged_user->can('modify-details-employee') || $logged_user->id == $account->employee_id || auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3)
		{
			$account->delete();
			return response()->json(['success' => __('Data is successfully deleted')]);
		}

		return response()->json(['error' => __('You are not authorized')]);
	}
}
