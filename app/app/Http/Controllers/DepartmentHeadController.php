<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\department;
use App\Models\DepartmentHead;
use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;


class DepartmentHeadController extends Controller
{
    public function index()
    {

        $colleges = College::get();
        $employees = Employee::leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
        ->select(
            'employees.id',
            'employees.first_name',
            'employees.last_name',
            'name_prefixes.prefix_name',
        )
        ->get();

        if (request()->ajax()) {
            $department_heads = DB::table('department_heads')
                ->join('colleges', 'department_heads.college_id', '=', 'colleges.id')
                ->join('departments', 'department_heads.department_id', '=', 'departments.id')
                ->join('employees', 'department_heads.department_head', '=', 'employees.id')
                ->leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->select(
                    'department_heads.*',
                    'colleges.name as college_name',
                    'departments.department_name as department_name',
                    DB::raw("CONCAT(name_prefixes.prefix_name, ' ', employees.first_name, ' ', employees.last_name) as department_head")
                )
                ->get();
            return datatables()->of($department_heads)
                ->addColumn('status', function ($data) {
                    if ($data->status == 1) {
                        return '<span class="badge bg-success text-white p-2" >Active</span>';
                    } else {
                        return '<span class="badge bg-danger text-white p-2">In-Active</span>';
                    }
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-department_head')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('edit-department_head')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action', 'status'])
                ->make(true);
        }
        return view('organization.department-head.index', compact('colleges','employees'));
    }


    public function store(Request $request)
    {

        // dd($request->all());
        $logged_user = auth()->user();

        if ($logged_user->can('store-department_head')) {

            $validator = Validator::make(
                $request->only('college_id', 'department_id', 'department_head', 'status'),
                [
                    'college_id' => 'required|exists:colleges,id',
                    'department_id' => 'required|exists:departments,id',
                    'department_head' => 'required',
                    'status' => 'required',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $exists = DB::table('department_heads')
                ->where('college_id', $request->college_id)
                ->where('department_id', $request->department_id)
                ->where('status', 1)
                ->exists();

            if ($exists) {
                return response()->json(['errors' => ['A department head already active or exists for this department and college.']]);
            }


            $data = [
                'college_id' => $request->college_id,
                'department_id' => $request->department_id,
                'department_head' => $request->department_head,
                'status' => $request->status,
            ];

            DepartmentHead::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }
        return response()->json(['success' => __('You are not authorized')]);
    }


    public function edit($id)
    {

        if (request()->ajax()) {
            $data = DepartmentHead::findOrFail($id);
            return response()->json([
                'data' => [
                    'id' => $data->id,
                    'college_id' => $data->college_id,
                    'department_id' => $data->department_id,
                    'department_head' => $data->department_head,
                    'status' => $data->status,
                ]
            ]);
        }
    }



    public function update(Request $request)
    {

        $logged_user = auth()->user();

        if ($logged_user->can('edit-department_head')) {
            $id = $request->hidden_id;

            $data = $request->only('status');

            $validator = Validator::make(
                $request->only('department_head', 'college_id', 'department_id', 'status'),
                [
                    'college_id' => 'required|exists:colleges,id',
                    'department_id' => 'required|exists:departments,id',
                    'department_head' => 'required',
                    'status' => 'required',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $exists = DB::table('department_heads')
                ->where('college_id', $request->college_id)
                ->where('department_id', $request->department_id)
                ->where('status', 1)
                ->where('id', '!=', $id)
                ->exists();

            if ($exists && $request->status == 1) {
                // Already exists and trying to set status to 1 → not allowed
                return response()->json(['errors' => ['Another active department head already exists for this college and department.']]);
            }

            // Either no active exists, or we are setting status = 0 → proceed
            DepartmentHead::whereId($id)->update($data);


            return response()->json(['success' => __('Data is successfully updated')]);
        }
        return response()->json(['success' => __('You are not authorized')]);
    }


    public function delete($id)
    {

        if (!env('USER_VERIFIED')) {
            return response()->json(['success' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-department_head')) {
            DepartmentHead::whereId($id)->delete();
            return "success";
        }
        return response()->json(['success' => __('You are not authorized')]);
    }


    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-department_head')) {

            $department_head_id = $request['department_headIdArray'];
            $department_head = DepartmentHead::whereIntegerInRaw('id', $department_head_id);
            if ($department_head->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Grade Pay')])]);
            } else {
                return response()->json(['error' => 'Error selected Grade Pays can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }


    public function getDepartmentss($college_id)
    {
        $departments = department::where('college_id', $college_id)->get();
        return response()->json($departments);
    }

    public function getEmployeess($college_id, $department_id)
    {
        $employees = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name'
            )
            ->where('employees.college_id', $college_id)
            ->where('employees.department_id', $department_id)
            ->get();

        return response()->json($employees);
    }

}
