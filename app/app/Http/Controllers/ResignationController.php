<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Resignation;
use Carbon\Carbon;
use DateTime;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ResignationController extends Controller
{

	public function index()
	{
		$logged_user = auth()->user();

		if (request()->ajax()) {
			return datatables()->of(Resignation::with('college', 'employee', 'department', 'employee.employeeType')->where('employee_id', $logged_user->id)->get())
				->setRowId(function ($resignation) {
					return $resignation->id;
				})
				->addColumn('college', function ($row) {
					return $row->college->name ?? '';
				})
				->addColumn('department', function ($row) {
					return $row->department->department_name ?? '';
				})

				->addColumn('employee', function ($row) {
					$employeeName = $row->employee->full_name ?? '';
					$employeeTypeName = $row->employee->employeeType->name ?? '';
					return $employeeName . ' (' . $employeeTypeName . ')';
				})

				->addColumn('action', function ($data) {
					$button = '<button type="button" name="show" id="' . $data->id . '" class="show_new btn btn-success btn-sm"><i class="dripicons-preview"></i></button>';
					$button .= '&nbsp;&nbsp;';

					$resignation_date = new DateTime($data->resignation_date);
					$current_date = new DateTime();
					// if ($resignation_date > $current_date->setTime(0, 0, 0, 0)) {
					if ((($data->status === 2) && ($data->hod_status === null) || ($data->status === 0) && ($data->hod_status === 0))) {
						$button .= '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						$button .= '&nbsp;&nbsp;';
					}
					// if (($data->status === 2) && ($data->hod_status === null)) {
					// 	$button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
					// }
					// } elseif ($resignation_date < $current_date->setTime(0, 0, 0, 0)) {
					// 	$button .= '<a href="' . route('resignations.restore', $data->id) . '" class="btn btn-secondary btn-sm" data-toggle="tooltip" data-placement="top" title="Restore Data"><i class="fa fa-undo"></i></button></a>';
					// 	$button .= '&nbsp;&nbsp;';
					// }
					return $button;
				})
				->rawColumns(['action'])
				->make(true);
		}

		return view('core_hr.resignation.index');
	}

	// protected function employeeLeaveDateSet($employee_id, $date)
	// {
	// 	$employee = Employee::find($employee_id);
	// 	$employee->exit_date = $date;
	// 	$employee->update();
	// }

	public function store(Request $request)
	{

		$logged_user = auth()->user();

		$validator = Validator::make(
			$request->only(
				'description',
				'resignation_date',
				'notice_date',
				'file'
			),
			[

				'resignation_date' => 'required',
				'notice_date' => 'required',
				'file' => 'nullable'
			]
		);

		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()]);
		}

		$employee_data = Employee::where('id', $logged_user->id)->first();

		$data = [];
		$data['employee_id'] = $employee_data->id;
		$data['college_id'] = $employee_data->college_id;
		$data['department_id'] = $employee_data->department_id;
		$data['employee_type_id'] = $employee_data->employee_type_id;
		$data['description'] = $request->description;
		$data['resignation_date'] = $request->resignation_date;
		$data['notice_date'] = $request->notice_date;
		$data['status'] = 2;


		if ($request->hasFile('file')) {
			$file = $request->file('file');
			$filename = time() . '_' . $file->getClientOriginalName();
			$file->move(public_path('uploads/resignation_files'), $filename);
			$data['file'] = $filename;
		}


		Resignation::create($data);
		// $this->employeeLeaveDateSet($employee_data->id, $request->resignation_date);
		// $notifiable = User::findOrFail($data['employee_id']);
		// $this->setEmployeeExitDate($employee_data->id, $request->resignation_date);

		return response()->json(['success' => __('Data Added successfully.')]);
	}

	public function show($id)
	{
		if (request()->ajax()) {
			$data = Resignation::findOrFail($id);

			$college_name = $data->college->name ?? '';
			$employee_name = $data->employee->full_name ?? '';
			$department = $data->department->department_name ?? '';


			$response = [
				'data' => $data,
				'employee_name' => $employee_name,
				'college_name' => $college_name,
				'department' => $department,


				// HOD
			'hod_approved_date' => $data->hod_approved_date ? Carbon::parse($data->hod_approved_date)->format('d-m-Y') : null,
			'hod_rejected_date' => $data->hod_rejected_date ? Carbon::parse($data->hod_rejected_date)->format('d-m-Y') : null,

			// Dean
			'dean_approved_date' => $data->dean_approved_date ? Carbon::parse($data->dean_approved_date)->format('d-m-Y') : null,
			'dean_rejected_date' => $data->dean_rejected_date ? Carbon::parse($data->dean_rejected_date)->format('d-m-Y') : null,

			// CPO
			'cpo_approved_date' => $data->cpo_approved_date ? Carbon::parse($data->cpo_approved_date)->format('d-m-Y') : null,
			'cpo_rejected_date' => $data->cpo_rejected_date ? Carbon::parse($data->cpo_rejected_date)->format('d-m-Y') : null,

			// Registrar
			'registrar_approved_date' => $data->registrar_approved_date ? Carbon::parse($data->registrar_approved_date)->format('d-m-Y') : null,
			'registrar_rejected_date' => $data->registrar_rejected_date ? Carbon::parse($data->registrar_rejected_date)->format('d-m-Y') : null,

			// VC
			'vc_approved_date' => $data->vc_approved_date ? Carbon::parse($data->vc_approved_date)->format('d-m-Y') : null,
			'vc_rejected_date' => $data->vc_rejected_date ? Carbon::parse($data->vc_rejected_date)->format('d-m-Y') : null,
			];

			return response()->json($response);
		}
	}


	public function edit($id)
	{
		if (request()->ajax()) {
			$data = Resignation::findOrFail($id);
			return response()->json(['data' => $data]);
		}
	}

	public function update(Request $request)
	{
		$logged_user = auth()->user();

		$id = $request->hidden_id;
		$validator = Validator::make(
			$request->only(
				'description',
				'resignation_date',
				'notice_date',
				'file'
			),
			[

				'resignation_date' => 'required',
				'notice_date' => 'required',
				'file' => 'nullable',
			]
		);


		if ($validator->fails()) {
			return response()->json(['errors' => $validator->errors()->all()]);
		}

		$employee_data = Employee::where('id', $logged_user->id)->first();

		$data = [];
		$data['description'] = $request->description;
		$data['resignation_date'] = $request->resignation_date;
		$data['notice_date'] = $request->notice_date;
		$data['employee_id'] = $employee_data->id;
		$data['college_id'] = $employee_data->college_id;
		$data['department_id'] = $employee_data->department_id;
		$data['employee_type_id'] = $employee_data->employee_type_id;
		$data['status'] = 2;

		$data['hod_status'] = null;
		$data['hod_approved_date'] = null;
		$data['hod_rejected_date'] = null;

		$data['dean_status'] = null;
		$data['dean_approved_date'] = null;
		$data['dean_rejected_date'] = null;

		$data['cpo_status'] = null;
		$data['cpo_approved_date'] = null;
		$data['cpo_rejected_date'] = null;

		$data['registrar_status'] = null;
		$data['registrar_approved_date'] = null;
		$data['registrar_rejected_date'] = null;

		$data['vc_status'] = null;
		$data['vc_approved_date'] = null;
		$data['vc_rejected_date'] = null;


		// File upload handling with old file deletion
		if ($request->hasFile('file')) {
			$resignation = Resignation::findOrFail($id);

			// Delete old file if exists
			if ($resignation->file && file_exists(public_path('uploads/resignation_files/' . $resignation->file))) {
				unlink(public_path('uploads/resignation_files/' . $resignation->file));
			}

			$file = $request->file('file');
			$filename = time() . '_' . $file->getClientOriginalName();
			$file->move(public_path('uploads/resignation_files'), $filename);
			$data['file'] = $filename;
		}

		Resignation::find($id)->update($data);
		// $this->employeeLeaveDateSet($employee_data->id, $request->resignation_date);
		// $this->setEmployeeExitDate($employee_data->id, $request->resignation_date);

		return response()->json(['success' => __('Data is successfully updated')]);
	}


	public function destroy($id)
	{
		if (!env('USER_VERIFIED')) {
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();


		$resignation = Resignation::find($id);

		// Delete the file if exists
		if ($resignation->file && file_exists(public_path('uploads/resignation_files/' . $resignation->file))) {
			unlink(public_path('uploads/resignation_files/' . $resignation->file));
		}


		$resignation->delete();

		// $this->setEmployeeExitDate($resignation->employee_id, null);

		return response()->json(['success' => __('Data is successfully deleted')]);
	}

	public function delete_by_selection(Request $request)
	{
		if (!env('USER_VERIFIED')) {
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}

		$logged_user = auth()->user();


		$resignation_ids = $request->input('resignationIdArray');

		// Fetch all resignations to delete
		$resignations = Resignation::whereIntegerInRaw('id', $resignation_ids)->get();

		foreach ($resignations as $resignation) {
			if ($resignation->file && file_exists(public_path('uploads/resignation_files/' . $resignation->file))) {
				@unlink(public_path('uploads/resignation_files/' . $resignation->file));
			}
		}

		// Delete records after files are removed
		$deleted = Resignation::whereIntegerInRaw('id', $resignation_ids)->delete();

		if ($deleted) {
			return response()->json(['success' => __('Multi Delete :key', ['key' => trans('file.Resignation')])]);
		}

		return response()->json(['error' => 'Error, selected resignation(s) could not be deleted']);
	}


	public function restore(Resignation $resignation)
	{
		Employee::where('id', $resignation->employee_id)
			->update(['exit_date' => null]);
		$resignation->delete();

		return redirect()->back()->with([
			'message' => 'Successfully Restored',
			'type' => 'success',
		]);
	}

	// protected function setEmployeeExitDate($employeeId, $resignationDate)
	// {
	// 	$exitDate = null;
	// 	if (!is_null($resignationDate)) {
	// 		$exitDate = Carbon::parse($resignationDate)->toDateString();
	// 	}
	// 	Employee::where('id', $employeeId)
	// 		->update(['exit_date' => $exitDate]);
	// }






	// HOD Resignation Management Start

	public function hod_pending()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.department_id', $employee->department_id)
			->where('resignations.status', 2)
			->where('resignations.hod_status', null)
			->where('resignations.dean_status', null)
			->where('resignations.cpo_status', null)
			->where('resignations.registrar_status', null)
			->where('resignations.vc_status', null)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.hod.pending', compact('resignations'));
	}

	public function hod_edit($id)
	{

		$resignation = DB::table('resignations')->where('id', $id)->where('status', 2)->first();

		$employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name', 'employee_types.name as employee_types_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.id', $resignation->employee_id)
			->first();

		return view('core_hr.resignation.hod.edit', compact('resignation', 'employee'));
	}
	public function hod_update(Request $request, $id)
	{

		$request->validate([
			'hod_status' => 'required',
			'hod_comment' => 'required',
			'file' => 'nullable|mimes:pdf|max:2048',
		]);

		$timezone = "Asia/Kolkata";

		// Format time in 12-hour format with AM/PM
		$timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


		// Optional: Check existence (will throw 404 if not found)
		$resignation = DB::table('resignations')->where('id', $id)->first();
		if (!$resignation) {
			abort(404, 'Resignation not found.');
		}

		// Get existing filename from the DB first
		$existingResignation = DB::table('resignations')->where('id', $id)->first();
		$filename = $existingResignation->hod_file;

		// Handle file upload if exists
		if ($request->hasFile('file')) {
			$file = $request->file('file');
			$filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
			$file->move(public_path('uploads/resignations/hod_files'), $filename);
		}

		$updateData = [
			'hod_file' => $filename,
			'hod_status' => $request->hod_status,

			'hod_approved_date' => null,
			'hod_rejected_date' => null,
		];

		if ($request->hod_status == 0) {

			$previous = $resignation->hod_rejected_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->hod_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;


			$updateData['hod_rejected_date'] = now();
			$updateData['hod_rejected_comment'] = $combined;

			// $updateData['dean_status'] = 0;
			// $updateData['cpo_status'] = 0;
			// $updateData['registrar_status'] = 0;
			// $updateData['vc_status'] = 0;

			$updateData['status'] = 0;
		} elseif ($request->hod_status == 1) {

			$previous = $resignation->hod_approved_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->hod_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;

			$updateData['hod_approved_date'] = now();
			$updateData['hod_approved_comment'] = $combined;
		}

		DB::table('resignations')->where('id', $id)->update($updateData);

		return redirect()->route('resignation.approval.hod_pending')->with('success', 'Resignation updated successfully.');
	}

	public function hod_approved()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.department_id', $employee->department_id)
			->whereIn('resignations.status', [1, 2])
			->where('resignations.hod_status', 1)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.hod.approved', compact('resignations'));
	}

	public function hod_rejected()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.department_id', $employee->department_id)
			->where('resignations.status', 0)
			->where('resignations.hod_status', 0)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.hod.rejected', compact('resignations'));
	}


	// HOD Resignation  End


	// Dean Resignation  Start

	public function dean_pending()
	{
        $collegeIdsRaw = DB::table('college_heads')->where('college_head', auth()->user()->id)->pluck('college_id');            // Collection: ['1,2', '3', ...]

        /* 2.  Flatten, trim, convert to int, unique → pure array */
        $collegeIds = $collegeIdsRaw
            ->flatMap(function ($ids) {
                return array_map('intval', array_filter(array_map('trim', explode(',', $ids))));
            })
            ->unique()
            ->values()
            ->all();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->whereIn('employees.college_id', $collegeIds)
			->where('resignations.status', 2)
			->where('resignations.hod_status', 1)
			->where('resignations.dean_status', null)
			->where('resignations.cpo_status', null)
			->where('resignations.registrar_status', null)
			->where('resignations.vc_status', null)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.dean.pending', compact('resignations'));
	}

	public function dean_edit($id)
	{

		$resignation = DB::table('resignations')->where('id', $id)->where('status', 2)->first();

		$employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name', 'employee_types.name as employee_types_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.id', $resignation->employee_id)
			->first();

		return view('core_hr.resignation.dean.edit', compact('resignation', 'employee'));
	}
	public function dean_update(Request $request, $id)
	{

		$request->validate([
			'dean_status' => 'required',
			'dean_comment' => 'required',
			'file' => 'nullable|mimes:pdf|max:2048',
		]);

		$timezone = "Asia/Kolkata";

		// Format time in 12-hour format with AM/PM
		$timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


		// Optional: Check existence (will throw 404 if not found)
		$resignation = DB::table('resignations')->where('id', $id)->first();
		if (!$resignation) {
			abort(404, 'Resignation not found.');
		}

		// Get existing filename from the DB first
		$existingResignation = DB::table('resignations')->where('id', $id)->first();
		$filename = $existingResignation->dean_file;

		// Handle file upload if exists
		if ($request->hasFile('file')) {
			$file = $request->file('file');
			$filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
			$file->move(public_path('uploads/resignations/dean_files'), $filename);
		}

		$updateData = [
			'dean_file' => $filename,
			'dean_status' => $request->dean_status,

			'dean_approved_date' => null,
			'dean_rejected_date' => null,
		];

		if ($request->dean_status == 0) {

			$previous = $resignation->dean_rejected_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->dean_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;


			$updateData['dean_rejected_date'] = now();
			$updateData['dean_rejected_comment'] = $combined;

			$updateData['hod_status'] = 0;
			$updateData['hod_approved_date'] = null;

			// $updateData['cpo_status'] = 0;
			// $updateData['registrar_status'] = 0;
			// $updateData['vc_status'] = 0;

			$updateData['status'] = 0;
		} elseif ($request->dean_status == 1) {

			$previous = $resignation->dean_approved_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->dean_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;

			$updateData['dean_approved_date'] = now();
			$updateData['dean_approved_comment'] = $combined;
		}

		DB::table('resignations')->where('id', $id)->update($updateData);

		return redirect()->route('resignation.approval.dean_pending')->with('success', 'Resignation updated successfully.');
	}

	public function dean_approved()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.college_id', $employee->college_id)
			->whereIn('resignations.status', [1, 2])
			->where('resignations.hod_status', 1)
			->where('resignations.dean_status', 1)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.dean.approved', compact('resignations'));
	}

	public function dean_rejected()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.college_id', $employee->college_id)
			->where('resignations.status', 0)
			->where('resignations.hod_status', 0)
			->where('resignations.dean_status', 0)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.dean.rejected', compact('resignations'));
	}


	// Dean Resignation  End


	// CPO Resignation  Start

	public function cpo_pending()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('resignations.employee_type_id', 1) // teaching
			->where('resignations.hod_status', 1)
			->where('resignations.dean_status', 1)
			->where('resignations.cpo_status', null)
			->where('resignations.registrar_status', null)
			->where('resignations.vc_status', null)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.cpo.pending', compact('resignations'));
	}

	public function cpo_edit($id)
	{

		$resignation = DB::table('resignations')->where('id', $id)->where('status', 2)->first();

		$employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name', 'employee_types.name as employee_types_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.id', $resignation->employee_id)
			->first();


		return view('core_hr.resignation.cpo.edit', compact('resignation', 'employee'));
	}
	public function cpo_update(Request $request, $id)
	{

		$request->validate([
			'cpo_status' => 'required',
			'cpo_comment' => 'required',
			'file' => 'nullable|mimes:pdf|max:2048',
		]);

		$timezone = "Asia/Kolkata";

		// Format time in 12-hour format with AM/PM
		$timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


		// Optional: Check existence (will throw 404 if not found)
		$resignation = DB::table('resignations')->where('id', $id)->first();
		if (!$resignation) {
			abort(404, 'Resignation not found.');
		}

		// Get existing filename from the DB first
		$existingResignation = DB::table('resignations')->where('id', $id)->first();
		$filename = $existingResignation->cpo_file;
		// Handle file upload if exists
		if ($request->hasFile('file')) {
			$file = $request->file('file');
			$filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
			$file->move(public_path('uploads/resignations/cpo_files'), $filename);
		}

		$updateData = [
			'cpo_file' => $filename,
			'cpo_status' => $request->cpo_status,

			'cpo_approved_date' => null,
			'cpo_rejected_date' => null,
		];

		if ($request->cpo_status == 0) {

			$previous = $resignation->cpo_rejected_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->cpo_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;


			$updateData['cpo_rejected_date'] = now();
			$updateData['cpo_rejected_comment'] = $combined;

			$updateData['hod_status'] = 0;
			$updateData['hod_approved_date'] = null;

			$updateData['dean_status'] = 0;
			$updateData['dean_approved_date'] = null;

			$updateData['registrar_status'] = 0;
			// $updateData['cpo_status'] = 0;
			// $updateData['vc_status'] = 0;

			$updateData['status'] = 0;
		} elseif ($request->cpo_status == 1) {

			$previous = $resignation->cpo_approved_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->cpo_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;

			$updateData['cpo_approved_date'] = now();
			$updateData['cpo_approved_comment'] = $combined;
		}

		DB::table('resignations')->where('id', $id)->update($updateData);

		return redirect()->route('resignation.approval.cpo_pending')->with('success', 'Resignation updated successfully.');
	}

	public function cpo_approved()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('resignations.employee_type_id', 1) // teaching
			->whereIn('resignations.status', [1, 2])
			->where('resignations.hod_status', 1)
			->where('resignations.dean_status', 1)
			->where('resignations.cpo_status', 1)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.cpo.approved', compact('resignations'));
	}

	public function cpo_rejected()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('resignations.employee_type_id', 1) // teaching
			->where('resignations.status', 0)
			->where('resignations.hod_status', 0)
			->where('resignations.dean_status', 0)
			->where('resignations.cpo_status', 0)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.cpo.rejected', compact('resignations'));
	}


	// CPO Resignation  End


	// registrar Resignation  Start

	public function registrar_pending()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('resignations.employee_type_id', 2) //  non-teaching
			->where('resignations.status', 2)
			->where('resignations.hod_status', 1)
			->where('resignations.dean_status', 1)
			->where('resignations.registrar_status', null)
			->where('resignations.vc_status', null)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.registrar.pending', compact('resignations'));
	}

	public function registrar_edit($id)
	{

		$resignation = DB::table('resignations')->where('id', $id)->where('status', 2)->first();

		$employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name', 'employee_types.name as employee_types_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.id', $resignation->employee_id)
			->first();


		return view('core_hr.resignation.registrar.edit', compact('resignation', 'employee'));
	}
	public function registrar_update(Request $request, $id)
	{

		$request->validate([
			'registrar_status' => 'required',
			'registrar_comment' => 'required',
			'file' => 'required|mimes:pdf|max:2048',
		]);

		$timezone = "Asia/Kolkata";

		// Format time in 12-hour format with AM/PM
		$timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


		// Optional: Check existence (will throw 404 if not found)
		$resignation = DB::table('resignations')->where('id', $id)->first();
		if (!$resignation) {
			abort(404, 'Resignation not found.');
		}

		// Get existing filename from the DB first
		$existingResignation = DB::table('resignations')->where('id', $id)->first();
		$filename = $existingResignation->registrar_file;
		// Handle file upload if exists
		if ($request->hasFile('file')) {
			$file = $request->file('file');
			$filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
			$file->move(public_path('uploads/resignations/registrar_files'), $filename);
		}

		$updateData = [
			'registrar_file' => $filename,
			'registrar_status' => $request->registrar_status,

			'registrar_approved_date' => null,
			'registrar_rejected_date' => null,
		];

		if ($request->registrar_status == 0) {

			$previous = $resignation->registrar_rejected_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->registrar_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;


			$updateData['registrar_rejected_date'] = now();
			$updateData['registrar_rejected_comment'] = $combined;

			$updateData['hod_status'] = 0;
			$updateData['hod_approved_date'] = null;

			$updateData['dean_status'] = 0;
			$updateData['dean_approved_date'] = null;

			$updateData['cpo_status'] = 0;
			$updateData['cpo_approved_date'] = null;

			// $updateData['registrar_status'] = 0;

			$updateData['status'] = 0;
		} elseif ($request->registrar_status == 1) {

			$previous = $resignation->registrar_approved_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->registrar_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;

			$updateData['registrar_approved_date'] = now();
			$updateData['registrar_approved_comment'] = $combined;

			$updateData['status'] = 1;
		}

		DB::table('resignations')->where('id', $id)->update($updateData);

		return redirect()->route('resignation.approval.registrar_pending')->with('success', 'Resignation updated successfully.');
	}

	public function registrar_approved()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('resignations.employee_type_id', 2) // non-teaching
			->whereIn('resignations.status', [1, 2])
			->where('resignations.hod_status', 1)
			->where('resignations.dean_status', 1)
			->where('resignations.registrar_status', 1)
			->where('resignations.vc_status', null)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.registrar.approved', compact('resignations'));
	}

	public function registrar_rejected()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('resignations.employee_type_id', 2) //  non-teaching
			->where('resignations.status', 0)
			->where('resignations.hod_status', 0)
			->where('resignations.dean_status', 0)
			->where('resignations.registrar_status', 0)
			->where('resignations.vc_status', 0)
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.registrar.rejected', compact('resignations'));
	}

	// registrar Resignation  End

	// VC Resignation  Start

	public function vc_pending()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignationsQuery = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('resignations.status', 2);

		$resignations = $resignationsQuery
			->where(function ($query) {
				$query->where(function ($q) {
					$q->where('employees.employee_type_id', 1)
						->where('resignations.hod_status', 1)
						->where('resignations.dean_status', 1)
						->where('resignations.cpo_status', 1)
						->whereNull('resignations.vc_status');
				})->orWhere(function ($q) {
					$q->where('employees.employee_type_id', 2)
						->where('resignations.hod_status', 1)
						->where('resignations.dean_status', 1)
						->where('resignations.registrar_status', 1)
						->whereNull('resignations.vc_status');
				});
			})
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.vc.pending', compact('resignations'));
	}

	public function vc_edit($id)
	{

		$resignation = DB::table('resignations')->where('id', $id)->where('status', 2)->first();

		$employee = Employee::join('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('employees.*', 'designations.designation_name', 'name_prefixes.prefix_name', 'employee_types.name as employee_types_name', 'colleges.name as college_name', 'departments.department_name')
			->where('employees.id', $resignation->employee_id)
			->first();

		return view('core_hr.resignation.vc.edit', compact('resignation', 'employee'));
	}
	public function vc_update(Request $request, $id)
	{

		$request->validate([
			'vc_status' => 'required',
			'vc_comment' => 'required',
			'file' => 'required|mimes:pdf|max:2048',
		]);

		$timezone = "Asia/Kolkata";

		// Format time in 12-hour format with AM/PM
		$timeWithAmPm = Carbon::now($timezone)->format('Y-m-d h:i:s A');


		// Optional: Check existence (will throw 404 if not found)
		$resignation = DB::table('resignations')->where('id', $id)->first();
		if (!$resignation) {
			abort(404, 'Resignation not found.');
		}

		// Get existing filename from the DB first
		$existingResignation = DB::table('resignations')->where('id', $id)->first();
		$filename = $existingResignation->vc_file;
		// Handle file upload if exists
		if ($request->hasFile('file')) {
			$file = $request->file('file');
			$filename = time() . '_' . preg_replace('/\s+/', '_', strtolower($file->getClientOriginalName()));
			$file->move(public_path('uploads/resignations/vc_files'), $filename);
		}

		$updateData = [
			'vc_file' => $filename,
			'vc_status' => $request->vc_status,

			'vc_approved_date' => null,
			'vc_rejected_date' => null,
		];

		if ($request->vc_status == 0) {

			$previous = $resignation->vc_rejected_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->vc_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;


			$updateData['vc_rejected_date'] = now();
			$updateData['vc_rejected_comment'] = $combined;

			$updateData['hod_status'] = 0;
			$updateData['hod_approved_date'] = null;

			$updateData['dean_status'] = 0;
			$updateData['dean_approved_date'] = null;

			$updateData['cpo_status'] = 0;
			$updateData['cpo_approved_date'] = null;

			$updateData['registrar_status'] = 0;
			$updateData['registrar_approved_date'] = null;

			// $updateData['vc_status'] = 0;

			$updateData['status'] = 0;
		} elseif ($request->vc_status == 1) {

			$previous = $resignation->vc_approved_comment ?? '';
			$newComment = $timeWithAmPm . ' - ' . $request->vc_comment;
			$combined = trim($previous) ? $previous . ', ' . $newComment : $newComment;

			$updateData['vc_approved_date'] = now();
			$updateData['vc_approved_comment'] = $combined;

			$updateData['status'] = 1;
		}

		DB::table('resignations')->where('id', $id)->update($updateData);

		return redirect()->route('resignation.approval.vc_pending')->with('success', 'Resignation updated successfully.');
	}

	public function vc_approved()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')

			->where(function ($query) {
				$query->where(function ($q) {
					$q->where('employees.employee_type_id', 1)
						->whereIn('resignations.status', [1, 2])
						->where('resignations.hod_status', 1)
						->where('resignations.dean_status', 1)
						->where('resignations.cpo_status', 1)
						->where('resignations.vc_status', 1);
				})->orWhere(function ($q) {
					$q->where('employees.employee_type_id', 2)
						->whereIn('resignations.status', [1, 2])
						->where('resignations.hod_status', 1)
						->where('resignations.dean_status', 1)
						->where('resignations.registrar_status', 1)
						->where('resignations.vc_status', 1);
				});
			})
			->orderBy('resignations.id', 'DESC')
			->get();


		return view('core_hr.resignation.vc.approved', compact('resignations'));
	}

	public function vc_rejected()
	{
		$employee = DB::table('employees')->where('employees.id', auth()->user()->id)->first();

		$resignations = DB::table('resignations')

			->leftjoin('employees', 'resignations.employee_id', '=', 'employees.id')
			->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
			->leftjoin('designations', 'employees.designation_id', '=', 'designations.id')
			->leftjoin('departments', 'employees.department_id', '=', 'departments.id')
			->leftjoin('colleges', 'employees.college_id', '=', 'colleges.id')
			->leftjoin('employee_types', 'employees.employee_type_id', '=', 'employee_types.id')

			->select('resignations.*', 'employees.first_name', 'employees.last_name', 'employee_types.name as employee_types_name', 'name_prefixes.prefix_name', 'designations.designation_name', 'colleges.name as college_name', 'departments.department_name')
			->where('resignations.status', 0)
			->where('resignations.hod_status', 0)
			->where('resignations.dean_status', 0)
			->where('resignations.cpo_status', 0)
			->where('resignations.registrar_status', 0)
			->where('resignations.vc_status', 0)
			->orderBy('resignations.id', 'DESC')
			->get();

		return view('core_hr.resignation.vc.rejected', compact('resignations'));
	}

	// VC Resignation  End

}
