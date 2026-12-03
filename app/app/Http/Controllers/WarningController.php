<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\Employee;
use App\Notifications\EmployeeWarningNotify;
use App\Models\User;
use App\Models\Warning;
use App\Models\WarningType;
use App\Models\designation;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class WarningController extends Controller
{

    /**
     * Display a listing of the resource.
     *
     * @return Response
     */


    public function index()
    {
        $logged_user = auth()->user();


        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->select('id', 'name')->get();
        } else {
            $colleges = College::select('id', 'name')->get();
        }

        $warning_types = WarningType::select('id', 'warning_title')->get();
        $designations = Designation::get();

        $warnings_data_for_match = DB::table('warnings')
            ->join('employees', 'warnings.warning_to', '=', 'employees.id')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->join('colleges', 'warnings.company_id', '=', 'colleges.id')
            ->select(
                'warnings.*',
                'colleges.name as college_name',
                DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
            )
            ->get();

        if (request()->ajax()) {

            $user = auth()->user();
            $employee_id = $user->id ?? null;
            $role_id = $user->role_users_id;


            if (auth()->user()->role_users_id == 3) {
                // Base query
                $warnings_query = DB::table('warnings')
                    ->join('employees', 'warnings.warning_to', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->join('colleges', 'warnings.company_id', '=', 'colleges.id')
                    ->select(
                        'warnings.*',
                        'colleges.name as college_name',
                        DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                    )
                    ->whereIn('employees.college_id', explode(',', auth()->user()->college_id));
            } else {
                // Base query
                $warnings_query = DB::table('warnings')
                    ->join('employees', 'warnings.warning_to', '=', 'employees.id')
                    ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                    ->join('colleges', 'warnings.company_id', '=', 'colleges.id')
                    ->select(
                        'warnings.*',
                        'colleges.name as college_name',
                        DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                    );
            }


            if ($role_id != 1 && auth()->user()->role_users_id != 3 && $employee_id) {
                $emp_designation_id = DB::table('employees')->where('id', $employee_id)->value('designation_id');

                $warnings_query->where(function ($query) use ($employee_id, $emp_designation_id) {
                    $query->where('warnings.warning_to', $employee_id)
                        ->orWhereRaw("FIND_IN_SET(?, warnings.other_consulting_officer)", [$emp_designation_id]);
                });
            }

            $warnings_data = $warnings_query->get();


            if ($warnings_data->isEmpty()) {
                return datatables()->of(collect([]))->make(true);
            }


            foreach ($warnings_data as $item) {
                $other_consulting_officer_Ids = explode(',', $item->other_consulting_officer);
                $designationIds = array_map('intval', $other_consulting_officer_Ids);

                $designationseNames = DB::table('designations')
                    ->whereIn('id', $designationIds)
                    ->pluck('designation_name')
                    ->toArray();

                $item->designation_names = !empty($designationseNames) ? implode(', ', $designationseNames) : 'N/A';
            }

            return datatables()->of($warnings_data)
                ->setRowId(function ($warnings) {
                    return $warnings->id;
                })
                ->addColumn('company', function ($row) {
                    return $row->college_name ?? ' ';
                })
                ->addColumn('warning_to', function ($row) {
                    return $row->employee_name ?? ' ';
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


                    if ($role_id == 1 || ($data->warning_to == $employee_id && (is_null($data->reply) || $data->reply == '')) || auth()->user()->role_users_id == 3) {
                        $button .= '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }


                    // if ($role_id == 1 || auth()->user()->role_users_id == 3) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }

                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('core_hr.warning.index', compact('colleges', 'warning_types', 'designations', 'warnings_data_for_match'));
    }





    /**
     * Show the form for creating a new resource.
     *
     * @return Response
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param Request $request
     * @return Response
     */
    public function store(Request $request)
    {
        // dd($request->all());
        $logged_user = auth()->user();

        $validator = Validator::make(
            $request->only(
                'subject',
                'description',
                'company_id',
                'warning_to',
                'warning_type',
                'warning_date',
                'file',
                'other_consulting_officer',
                'reply'
            ),
            [
                'company_id' => 'required',
                'subject' => 'required',
                'warning_to' => 'required',
                'warning_type' => 'required',
                'warning_date' => 'required',
                'file' => 'nullable',
                'other_consulting_officer' => 'nullable',
                'reply' => 'nullable',
            ]
        );


        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }


        $data = [];

        $data['warning_to'] = $request->warning_to;
        $data['company_id'] = $request->company_id;
        $data['warning_type'] = $request->warning_type;
        $data['subject'] = $request->subject;
        $data['description'] = $request->description;
        $data['status'] = $request->status;
        $data['warning_date'] = $request->warning_date;

        $data['other_consulting_officer'] = implode(',', $request->other_consulting_officer);
        $data['reply'] = $request->reply;

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path('uploads/warning_files'), $filename);
            $data['file'] = $filename;
        }


        Warning::create($data);

        $notifiable = User::findOrFail($data['warning_to']);

        $notifiable->notify(new EmployeeWarningNotify($data, 'store'));

        return response()->json(['success' => __('Data Added successfully.')]);
    }


    /**
     * Display the specified resource.
     *
     * @param int $id
     * @return Response
     */
    public function show($id)
    {
        if (request()->ajax()) {
            $data = Warning::findOrFail($id);

            $company_name = $data->college->name ?? '';
            $warning_to = $data->WarningTo->full_name ?? '';
            $warning_type_name = $data->WarningType->warning_title ?? '';

            // Get consulting officer designation names
            $designationIds = explode(',', $data->other_consulting_officer);
            $consulting_officer_names = \App\Models\designation::whereIn('id', $designationIds)->pluck('designation_name')->toArray();
            $consulting_officer_names_string = implode(', ', $consulting_officer_names);

            return response()->json([
                'data' => $data,
                'warning_to_employee' => $warning_to,
                'company_name' => $company_name,
                'warning_type_name' => $warning_type_name,
                'consulting_officer_names' => $consulting_officer_names_string
            ]);
        }
    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return Response
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = Warning::findOrFail($id);

            $employees = Employee::with('namePrefix')
                ->select('id', 'first_name', 'last_name', 'prefix_id')
                ->where('college_id', $data->company_id)
                ->where('is_active', 1)
                ->get();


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


    /**
     * Update the specified resource in storage.
     *
     * @param Request $request
     * @param int $id
     * @return Response
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();
        $id = $request->hidden_id;

        // Fetch existing warning for validation, file deletion, and access check
        $warning = Warning::findOrFail($id);

        // Check if user is Admin
        $isAdmin = $logged_user->role_users_id == 1;
        $isCollegeAdmin = $logged_user->role_users_id == 3;

        // Validation Rules
        $rules = ($isAdmin || $isCollegeAdmin) ? [
            'company_id' => 'required',
            'subject' => 'required',
            'warning_to' => 'required',
            'warning_type' => 'required',
            'warning_date' => 'required',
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


        if (!$isAdmin && !$isCollegeAdmin && $warning->warning_to != $logged_user->id) {
            return response()->json(['error' => __('You are not authorized to update this warning')], 403);
        }

        // Data Update
        $data = [];

        if ($isAdmin || $isCollegeAdmin) {
            $data['subject'] = $request->subject;
            $data['description'] = $request->description;
            $data['warning_date'] = $request->warning_date;
            $data['company_id'] = $request->company_id;
            $data['warning_to'] = $request->warning_to;
            $data['warning_type'] = $request->warning_type;
            $data['status'] = $request->status ?? $warning->status;
            $data['other_consulting_officer'] = is_array($request->other_consulting_officer)
                ? implode(',', $request->other_consulting_officer)
                : null;
        }

        // File Upload Logic
        if ($request->hasFile('file')) {
            if ($warning->file && file_exists(public_path('uploads/warning_files/' . $warning->file))) {
                unlink(public_path('uploads/warning_files/' . $warning->file));
            }

            $file = $request->file('file');
            $filename = time() . '_' . $file->getClientOriginalName();
            $file->move(public_path('uploads/warning_files'), $filename);
            $data['file'] = $filename;
        }

        // Reply update – allowed for all
        $data['reply'] = $request->reply;

        // Final Update
        Warning::whereId($id)->update($data);

        // Send Notification to recipient (if warning_to is present)
        if (!empty($data['warning_to'])) {
            $notifiable = User::where('id', $data['warning_to'])->first();
            if ($notifiable) {
                $notifiable->notify(new EmployeeWarningNotify($data, 'update'));
            }
        }

        return response()->json(['success' => __('Data is successfully updated')]);
    }


    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return Response
     */
    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();


        $warning = Warning::findOrFail($id);

        // Delete the file if exists
        if ($warning->file && file_exists(public_path('uploads/warning_files/' . $warning->file))) {
            unlink(public_path('uploads/warning_files/' . $warning->file));
        }

        $warning->delete();

        return response()->json(['success' => __('Data is successfully deleted')]);
    }


    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();


        $warning_ids = $request['warningIdArray'];
        $warnings = Warning::whereIn('id', $warning_ids)->get();

        foreach ($warnings as $warning) {
            if ($warning->file && file_exists(public_path('uploads/warning_files/' . $warning->file))) {
                unlink(public_path('uploads/warning_files/' . $warning->file));
            }
        }

        $deleted = Warning::whereIn('id', $warning_ids)->delete();

        if ($deleted) {
            return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Warning')])]);
        } else {
            return response()->json(['error' => 'Error, selected Warnings cannot be deleted']);
        }
    }
}
