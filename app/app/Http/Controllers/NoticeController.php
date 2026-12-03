<?php

namespace App\Http\Controllers;


use App\Models\College;
use App\Models\Employee;
use App\Models\department;
use App\Models\Notice;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class NoticeController extends Controller
{
    /**
     * Display a listing of the resource.
     */

    public function index(Request $request)
    {
        $filter_input = $request->input('department_id_filter');
        $logged_user = auth()->user();


        if (auth()->user()->role_users_id == 3) {
            $colleges = College::whereIn('id', explode(',', auth()->user()->college_id))->select('id', 'name')->get();
        } else {
            $colleges = College::select('id', 'name')->get();
        }
        $departments = Department::all(); // Capitalize for PSR standards
        $employees = Employee::all();

        if ($request->ajax()) {
            // Base query

            if (auth()->user()->role_users_id == 3) {
                $notice_documents = DB::table('notices')
                    ->leftJoin('colleges', 'notices.college', '=', 'colleges.id')
                    ->leftJoin('departments', 'notices.department', '=', 'departments.id')
                    ->select(
                        'notices.*',
                        'colleges.name as college_name',
                        'departments.department_name',
                        'notices.name as relation_data'
                    )
                    ->whereIn('notices.college', explode(',', auth()->user()->college_id));
            } else {
                $notice_documents = DB::table('notices')
                    ->leftJoin('colleges', 'notices.college', '=', 'colleges.id')
                    ->leftJoin('departments', 'notices.department', '=', 'departments.id')
                    ->select(
                        'notices.*',
                        'colleges.name as college_name',
                        'departments.department_name',
                        'notices.name as relation_data'
                    );
            }

            // Role-based filter
            if ($logged_user->role_users_id != 1 && auth()->user()->role_users_id != 3) {
                $notice_documents->where(function ($query) use ($logged_user) {
                    $query->whereRaw("FIND_IN_SET(?, notices.name)", [$logged_user->id]);
                });
            }

            // Department filter
            if (!empty($filter_input)) {
                $notice_documents->where('notices.tag', $filter_input);
            }

            $notice_documents = $notice_documents->orderBy('id', 'DESC');
            $notice_documents = $notice_documents->get();

            // Attach full name(s) with prefix to each notice
            foreach ($notice_documents as $notice) {
                $employeeIds = explode(',', $notice->relation_data);

                if (!empty($employeeIds)) {
                    $names = DB::table('employees')
                        ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                        ->whereIn('employees.id', $employeeIds)
                        ->selectRaw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) as full_name")
                        ->pluck('full_name')
                        ->toArray();

                    $notice->employee_names = implode(', ', $names);
                } else {
                    $notice->employee_names = 'N/A';
                }

                 // 🔹 DEPARTMENTS
                $departmentIds = explode(',', $notice->department);
                if (!empty($departmentIds)) {
                    $deptNames = DB::table('departments')
                        ->whereIn('departments.id', $departmentIds)
                        ->pluck('department_name')
                        ->toArray();
                    $notice->department_names = implode(', ', $deptNames);
                } else {
                    $notice->department_names = 'N/A';
                }
            }

            return datatables()->of($notice_documents)
                ->setRowId(fn($notice) => $notice->id)
                ->addColumn('college', fn($row) => $row->college_name ?? 'N/A')
                ->addColumn('department', fn($row) => $row->department_names ?? 'N/A')
                ->addColumn('employee', fn($row) => $row->employee_names)
                ->addColumn('document', function ($data) {
                    if ($data->document) {
                        $downloadUrl = asset('uploads/documents/' . $data->document);
                        return '<a href="' . $downloadUrl . '" class="btn btn-success btn-sm" target="_blank">
									 <i class="fa fa-eye"></i> ' . trans('file.View') . '
								 </a>';
                    }
                    return 'No File';
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->role_users_id == 1 || auth()->user()->role_users_id == 3) {
                        $button .= '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        // $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    }
                    return $button;
                })
                ->rawColumns(['action', 'document', 'employee'])
                ->make(true);
        }

        return view('notice.index', compact('colleges', 'departments', 'employees'));
    }




    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {


        $logged_user = auth()->user();



        $validator = Validator::make(
            $request->only('document'),
            [
                'document' => 'required|mimes:pdf|max:2048',


            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }


        if ($request->college == 1) {
            $tag = 'UNIVERSITY';
        } else {
            if (empty($request->department) && empty($request->name)) {
                $tag = 'COLLEGE';
            } else {
                if (empty($request->name)) {
                    $tag = 'DEPARTMENT';
                } else {
                    $tag = 'INDIVIDUAL';
                }
            }
        }
        $data = [];

        $data['college'] = $request->college;
        // $data['department'] = $request->department;
        $data['department'] = is_array($request->department) ? implode(',', $request->department) : $request->department;
        // $data['name'] = implode(',', $request->name);
        $data['name'] = is_array($request->name) ? implode(',', $request->name) : $request->name;

        $data['tag'] = $tag;
        $data['file_name'] = $request->file_name;
        $data['description'] = $request->description;
        $data['identification'] = $request->identification;
        $data['external'] = $request->external;
        $file = $request->file('document');
        $file_name = null;

        if ($file && $file->isValid()) {
            $file_name = time() . '.' . $file->getClientOriginalExtension();
            $file->storeAs('documents/', $file_name);

            $data['document'] = $file_name;
        }

        Notice::create($data);

        return response()->json(['success' => __('Data Added successfully.')]);
    }

    public function edit($id)
    {
        if (request()->ajax()) {
            $data = Notice::findOrFail($id);
            return response()->json(['data' => $data]);
        }
    }

    /**
     * Display the specified resource.
     */

    /**
     * Show the form for editing the specified resource.
     */

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();


        $id = $request->hidden_id;
        $notice = Notice::findOrFail($id);

        $validator = Validator::make(
            $request->only('document'),
            [
                // 'document' => 'required|mimes:pdf|max:2048',
                'document' => 'nullable|mimes:pdf|max:2048',

            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }
        $data = $request->only([
            'college',
            'department',
            'name',
            'file_name',
            'description',
            'identification',
            'external'
        ]);
        $data['name'] = is_array($request->name) ? implode(',', $request->name) : $request->name;
        $data['department'] = is_array($request->department) ? implode(',', $request->department) : $request->department;
        $file = $request->file('document');

        if ($file && $file->isValid()) {

            if ($notice->document) {
                $oldFilePath = public_path('uploads/documents/' . $notice->document);
                if (file_exists($oldFilePath)) {
                    unlink($oldFilePath);
                }
            }

            $file_name = time() . '.' . $file->getClientOriginalExtension();
            $file->move(public_path('uploads/documents/'), $file_name);
            $data['document'] = $file_name;
        }

        $notice->update($data);

        return response()->json(['success' => __('Data is successfully updated')]);
    }


    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        $logged_user = auth()->user();


        $notice = Notice::findOrFail($id);

        if ($notice->document) {
            $filePath = public_path('uploads/documents/' . $notice->document);
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }

        $notice->delete();

        return response()->json(['success' => __('Data is successfully deleted')]);
    }


    public function getDepartments($college_id)
    {
        $departments = Department::where('college_id', $college_id)->get();
        return response()->json($departments);
    }

    public function getEmployees(Request $request)
    {
        $department_ids = $request->input('department_ids', []); // array of dept IDs

        $employees = Employee::select('employees.*', 'name_prefixes.prefix_name')
            ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->whereIn('department_id', $department_ids)
            ->get();

        return response()->json($employees);
    }

    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();


        $files_id = $request['noticeIdArray'];
        $files = Notice::whereIn('id', $files_id)->get();

        foreach ($files as $file) {
            $file_path = $file->document;

            if ($file_path) {
                $file_path = public_path('uploads/documents/' . $file_path);
                if (file_exists($file_path)) {
                    unlink($file_path);
                }
            }
            $file->delete();
        }

        return response()->json(['success' => __('Documents deleted successfully.')]);
    }
}
