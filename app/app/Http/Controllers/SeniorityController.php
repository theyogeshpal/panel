<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\designation;
use App\Models\Employee;
use App\Models\EmployeeType;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class SeniorityController extends Controller
{

	/**
	 * Display a listing of the resource.
	 *
	 * @return Response
	 */
	public function index(Request $request)
	{
		$logged_user = auth()->user();

		// Load employee types and designations
		$employee_types = EmployeeType::all();


		$designations = Designation::get();




		// Set user-specific values
		if ($logged_user->role_users_id != 1 && $logged_user->role_users_id != 3) {

			$user_employee_data = Employee::find($logged_user->id);

			$user_designation_id = $user_employee_data->designation_id;
			$user_group_name = $user_employee_data->group_name;
			$user_employee_type_id = $user_employee_data->employee_type_id;

			$designation_name = Designation::find($user_designation_id);
			$employee_type_name = EmployeeType::find($user_employee_type_id);
		} else {
			$user_designation_id = $user_group_name = $user_employee_type_id = null;
			$designation_name = $employee_type_name = null;
		}


		// Handle AJAX request
		if ($request->ajax()) {
			$employees = collect(); // default empty

			// if (!empty($request->employee_category_id) && !empty($request->group_id) && !empty($request->designation_id)) {
			if (!empty($request->employee_category_id) && !empty($request->designation_id)) {

				if(auth()->user()->role_users_id == 3){
					$employees = Employee::with(['college:id,name', 'department:id,department_name', 'user:id,first_name'])
					->where('is_active', 1)
					->where('employee_type_id', $request->employee_category_id)
					// ->where('group_name', $request->group_id)
					->where('designation_id', $request->designation_id)
					->whereIn('college_id', explode(',', auth()->user()->college_id))
					->orderBy('joining_date', 'asc')
					->orderBy('date_of_birth', 'asc')
					->orderBy('first_name', 'asc')
					->get();
				}else{
					$employees = Employee::with(['college:id,name', 'department:id,department_name', 'user:id,first_name'])
					->where('is_active', 1)
					->where('employee_type_id', $request->employee_category_id)
					// ->where('group_name', $request->group_id)
					->where('designation_id', $request->designation_id)
					->orderBy('joining_date', 'asc')
					->orderBy('date_of_birth', 'asc')
					->orderBy('first_name', 'asc')
					->get();

				}


			}

			return datatables()->of($employees)
				->setRowId(fn($employee) => $employee->id)
				->addColumn('name', fn($row) => $row->full_name)
				->addColumn('joining_date', fn($row) => $row->joining_date ?? '')
				->addColumn('department', fn($row) => $row->department->department_name ?? '')
				->make(true);
		}

		return view('seniority.index', compact(
			'employee_types',
			'designations',
			'user_designation_id',
			'user_group_name',
			'user_employee_type_id',
			'designation_name',
			'employee_type_name'
		));
	}
}
