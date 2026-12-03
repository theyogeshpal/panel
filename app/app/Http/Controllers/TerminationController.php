<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\Employee;
use App\Notifications\EmployeeTerminationNotify;
use App\Models\Termination;
use App\Models\TerminationType;
use App\Models\designation;
use App\Models\User;
use DateTime;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class TerminationController extends Controller
{
    public function index()
    {
        $logged_user = auth()->user();
        
		if(auth()->user()->role_users_id == 3){
			$colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->select('id', 'name')->get();
		}else{
			$colleges = College::select('id', 'name')->get();
		}
        $termination_types = TerminationType::select('id', 'termination_title')->get();
        $designations = Designation::get();

        $terminations_data_for_match = DB::table('terminations')
            ->join('employees', 'terminations.terminated_employee', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('colleges', 'terminations.company_id', '=', 'colleges.id')
            ->select(
                'terminations.*',
                'colleges.name as college_name',
                DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
            )
            ->get();



        if (request()->ajax()) {

            $user = auth()->user();
            $employee_id = $user->id ?? null;
            $role_id = $user->role_users_id;

            if(auth()->user()->role_users_id == 3){

                $terminations_query = DB::table('terminations')
                    ->join('employees', 'terminations.terminated_employee', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->join('colleges', 'terminations.company_id', '=', 'colleges.id')
                    ->select(
                        'terminations.*',
                        'colleges.name as college_name',
                        DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                    )
                    ->whereIn('employees.college_id', explode(',', auth()->user()->college_id));

            }else{

                $terminations_query = DB::table('terminations')
                ->join('employees', 'terminations.terminated_employee', '=', 'employees.id')
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->join('colleges', 'terminations.company_id', '=', 'colleges.id')
                ->select(
                    'terminations.*',
                    'colleges.name as college_name',
                    DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                );

            }


            if ($role_id != 1 && auth()->user()->role_users_id != 3 && $employee_id) {
                $emp_designation_id = DB::table('employees')->where('id', $employee_id)->value('designation_id');

                $terminations_query->where(function ($query) use ($employee_id, $emp_designation_id) {
                    $query->where('terminations.terminated_employee', $employee_id)
                        ->orWhereRaw("FIND_IN_SET(?, terminations.other_consulting_officer)", [$emp_designation_id]);
                });
            }

            $terminations_data = $terminations_query->get();


            if ($terminations_data->isEmpty()) {
                return datatables()->of(collect([]))->make(true);
            }


            foreach ($terminations_data as $item) {
                $other_consulting_officer_Ids = explode(',', $item->other_consulting_officer);
                $designationIds = array_map('intval', $other_consulting_officer_Ids);

                $designationseNames = DB::table('designations')
                    ->whereIn('id', $designationIds)
                    ->pluck('designation_name')
                    ->toArray();

                $item->designation_names = !empty($designationseNames) ? implode(', ', $designationseNames) : 'N/A';
            }

            return datatables()->of($terminations_data)
                ->setRowId(function ($termination) {
                    return $termination->id;
                })
                ->addColumn('company', function ($row) {
                    return $row->college_name ?? ' ';
                })
                ->addColumn('terminated_employee', function ($row) {
                    return $row->employee_name;
                })
                ->addColumn('other_consulting_officer', function ($row) {
                    return $row->designation_names ?? ' ';
                })
                ->addColumn('action', function ($data) {
                    $user = auth()->user();
                    $employee_id = $user->id ?? null;
                    $role_id = $user->role_users_id;

                    $button = '<button type="button" name="show" id="' . $data->id . '" class="show_new btn btn-success btn-sm"><i class="dripicons-preview"></i></button>';
                    $button .= '&nbsp;&nbsp;';

                    $termination_date = new DateTime($data->termination_date);
                    $current_date = new DateTime();

                    if ($termination_date > $current_date->setTime(0, 0, 0, 0)) {

                        if ($role_id == 1 || ($data->terminated_employee == $employee_id && (is_null($data->reply) || $data->reply == '')) || auth()->user()->role_users_id == 3){
                            $button .= '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                            $button .= '&nbsp;&nbsp;';
                        }

                        // if ($role_id == 1 || auth()->user()->role_users_id == 3) {
                        //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                        // }
                    } 
                    // elseif ($termination_date < $current_date->setTime(0, 0, 0, 0)) {
                    //     $button .= '<a href="' . route('terminations.restore', $data->id) . '" class="btn btn-secondary btn-sm" data-toggle="tooltip" data-placement="top" title="Restore Data"><i class="fa fa-undo"></i></button></a>';
                    //     $button .= '&nbsp;&nbsp;';
                    // }

                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('core_hr.termination.index', compact('colleges', 'termination_types', 'designations', 'terminations_data_for_match'));
    }

    public function store(Request $request)
    {
        $logged_user = auth()->user();


        $validator = Validator::make(
            $request->only('description', 'company_id', 'terminated_employee', 'termination_type', 'termination_date', 'notice_date', 'file', 'other_consulting_officer', 'reply'),
            [
                'company_id' => 'required',
                'terminated_employee' => 'required',
                'termination_type' => 'required',
                'termination_date' => 'required',
                'notice_date' => 'required',
                'file' => 'nullable',
                'other_consulting_officer' => 'nullable',
                'reply' => 'nullable',
            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $data = [];

        $data['terminated_employee'] = $request->terminated_employee;
        $data['company_id'] = $request->company_id;
        $data['termination_type'] = $request->termination_type;
        $data['description'] = $request->description;
        $data['termination_date'] = $request->termination_date;
        $data['notice_date'] = $request->notice_date;

        $data['other_consulting_officer'] = implode(',', $request->other_consulting_officer);
        $data['reply'] = $request->reply;

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path('uploads/termination_files'), $filename);
            $data['file'] = $filename;
        }



        Termination::create($data);

        $notifiable = User::findOrFail($data['terminated_employee']);

        $this->employeeLeaveDateSet($request->terminated_employee, $request->termination_date);

        $notifiable->notify(new EmployeeTerminationNotify($data['termination_date']));

        return response()->json(['success' => __('Data Added successfully.')]);
    }

    public function show($id)
    {
        if (request()->ajax()) {
            $data = Termination::findOrFail($id);
            $company_name = $data->college->name ?? '';

            $termination_to = $data->employee->full_name;

            $termination_type_name = $data->TerminationType->termination_title;

            // Get consulting officer designation names
            $designationIds = explode(',', $data->other_consulting_officer);
            $consulting_officer_names = \App\Models\designation::whereIn('id', $designationIds)->pluck('designation_name')->toArray();
            $consulting_officer_names_string = implode(', ', $consulting_officer_names);

            return response()->json([
                'data' => $data,
                'termination_to_employee' => $termination_to,
                'company_name' => $company_name,
                'termination_type_name' => $termination_type_name,
                'consulting_officer_names' => $consulting_officer_names_string
            ]);
        }
    }

    public function edit($id)
    {
        if (request()->ajax()) {
            $data = Termination::findOrFail($id);
            $employees = Employee::with('namePrefix')
                ->select('id', 'first_name', 'last_name', 'prefix_id')
                ->where('college_id', $data->company_id)
                ->where('is_active', 1)
                ->get();

            // Employees me prefix_name add  for easy use in JS
            $employees->transform(function ($employee) {
                $employee->prefix_name = $employee->namePrefix ? $employee->namePrefix->prefix_name : '';
                return $employee;
            });

            $consultingOfficerIds = explode(',', $data->other_consulting_officer);

            return response()->json([
                'data' => $data,
                'employees' => $employees,
                'consulting_officers' => $consultingOfficerIds
            ]);
        }
    }

    public function update(Request $request)
    {
        $logged_user = auth()->user();
        $id = $request->hidden_id;

        $termination = Termination::findOrFail($id);
        $isAdmin = $logged_user->role_users_id == 1;
        $isCollegeAdmin = $logged_user->role_users_id == 3;

        // Validation rules
        $rules = ($isAdmin || $isCollegeAdmin) ? [
            'company_id' => 'required',
            'terminated_employee' => 'required',
            'termination_type' => 'required',
            'termination_date' => 'required',
            'notice_date' => 'required',
            'file' => 'nullable|file',
            'other_consulting_officer' => 'nullable|array',
            'reply' => 'nullable|string',
        ] : [
            'reply' => 'required|string',
        ];

        $validator = Validator::make($request->all(), $rules);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // Non-admins can only update their own termination record
        if (!$isAdmin && !$isCollegeAdmin && $termination->terminated_employee != $logged_user->id) {
            return response()->json(['error' => __('You are not authorized to update this termination')], 403);
        }

        $data = [];

        // Admin-only fields
        if ($isAdmin || $isCollegeAdmin) {
            $data['description'] = $request->description;
            $data['termination_date'] = $request->termination_date;
            $data['notice_date'] = $request->notice_date;
            $data['company_id'] = $request->company_id;
            $data['terminated_employee'] = $request->terminated_employee;
            $data['termination_type'] = $request->termination_type;
            $data['other_consulting_officer'] = is_array($request->other_consulting_officer)
                ? implode(',', $request->other_consulting_officer)
                : null;
        }

        // File upload (admin only)
        if (($isAdmin || $isCollegeAdmin) && $request->hasFile('file')) {
            // Delete old file if exists
            if ($termination->file && file_exists(public_path('uploads/termination_files/' . $termination->file))) {
                unlink(public_path('uploads/termination_files/' . $termination->file));
            }

            $file = $request->file('file');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path('uploads/termination_files'), $filename);
            $data['file'] = $filename;
        }

        // Reply is allowed for all
        $data['reply'] = $request->reply;

        // Update the record
        $termination->update($data);

        // Only notify and set leave info if admin
        if ($isAdmin || $isCollegeAdmin) {
            $notifiable = User::findOrFail($request->terminated_employee);

            // Set employee exit date
            Employee::where('id', $request->terminated_employee)
                ->update(['exit_date' => $request->termination_date]);

            // Update leave records
            $this->employeeLeaveDateSet($request->terminated_employee, $request->termination_date);

            // Send notification with updated termination model
            $notifiable->notify(new EmployeeTerminationNotify($termination->fresh()));
        }

        return response()->json(['success' => __('Data is successfully updated')]);
    }


    public function destroy($id)
    {
        if (! env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();


        $termination = Termination::find($id);

        // Delete the file if exists
        if ($termination->file && file_exists(public_path('uploads/termination_files/' . $termination->file))) {
            unlink(public_path('uploads/termination_files/' . $termination->file));
        }


        $termination->delete();

        Employee::where('id', $termination->terminated_employee)
            ->update(['exit_date' => null]);

        return response()->json(['success' => __('Data is successfully deleted')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();



        $termination_ids = $request['terminationIdArray'];

        // Fetch the terminations to be deleted
        $terminations = Termination::whereIn('id', $termination_ids)->get();

        // Delete associated files
        foreach ($terminations as $termination) {
            if ($termination->file && file_exists(public_path('uploads/termination_files/' . $termination->file))) {
                @unlink(public_path('uploads/termination_files/' . $termination->file));
            }
        }

        // Now delete the records
        $delete = Termination::whereIn('id', $termination_ids)->delete();

        if ($delete) {
            return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Termination')])]);
        } else {
            return response()->json(['error' => 'Error, selected Terminations cannot be deleted']);
        }
    }


    public function restore(Termination $termination)
    {
        Employee::where('id', $termination->terminated_employee)
            ->update(['exit_date' => null]);
        $termination->delete();

        return redirect()->back()->with([
            'message' => 'Successfully Restored',
            'type' => 'success',
        ]);
    }

    protected function employeeLeaveDateSet($employee_id, $date)
    {
        $employee = Employee::find($employee_id);
        $employee->exit_date = $date;
        $employee->update();
    }
}
