<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\CollegeHead;
use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class CollegeHeadController extends Controller
{
    public function index()
    {
        $colleges = College::all();

        $employees = Employee::leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.id',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name'
            )
            ->get();

        if (request()->ajax()) {
            $college_heads = DB::table('college_heads')
                ->join('employees', 'college_heads.college_head', '=', 'employees.id') // using `college_head` from DB
                ->leftJoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
                ->select(
                    'college_heads.*',
                    DB::raw("CONCAT(COALESCE(name_prefixes.prefix_name, ''), ' ', employees.first_name, ' ', employees.last_name) as employee_name")
                )
                ->get();

            foreach ($college_heads as $head) {
                $collegeIds = explode(',', $head->college_id);
                $collegeIds = array_map('intval', $collegeIds);

                $collegeNames = DB::table('colleges')
                    ->whereIn('id', $collegeIds)
                    ->pluck('name')
                    ->toArray();

                $head->college_names = !empty($collegeNames) ? implode(', ', $collegeNames) : 'N/A';
            }

            return datatables()->of($college_heads)
                ->addColumn('employee_name', fn($data) => $data->employee_name)
                ->addColumn('college_names', fn($data) => $data->college_names)
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-college_head')) {
                        $button .= '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>&nbsp;';
                    }
                    // if (auth()->user()->can('delete-college_head')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('organization.college-head.index', compact('colleges', 'employees'));
    }

    public function store(Request $request)
    {
        if (!auth()->user()->can('store-college_head')) {
            return response()->json(['success' => __('You are not authorized')]);
        }

        $validator = Validator::make($request->all(), [
            'college_id' => 'required|array|min:1',
            'college_id.*' => 'exists:colleges,id',
            'college_head' => 'required|exists:employees,id',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // Check if employee is already assigned
        if (CollegeHead::where('college_head', $request->college_head)->exists()) {
            return response()->json(['errors' => ['This college head is already assigned.']]);
        }

        CollegeHead::create([
            'college_id' => implode(',', $request->college_id),
            'college_head' => $request->college_head,
        ]);

        return response()->json(['success' => __('College head assigned successfully.')]);
    }

    public function edit($id)
    {
        if (!request()->ajax()) return;

        $data = CollegeHead::findOrFail($id);

        $employees = Employee::with('namePrefix')
            ->select('id', 'first_name', 'last_name', 'prefix_id')
            ->where('is_active', 1)
            ->get()
            ->transform(function ($employee) {
                $employee->prefix_name = $employee->namePrefix->prefix_name ?? '';
                return $employee;
            });

        return response()->json([
            'data' => [
                'id' => $data->id,
                'college_id' => explode(',', $data->college_id),
                'college_head' => $data->college_head, // send field back as `college_head`
            ],
            'employees' => $employees
        ]);
    }

    public function update(Request $request)
    {
        if (!auth()->user()->can('edit-college_head')) {
            return response()->json(['success' => __('You are not authorized')]);
        }

        $id = $request->hidden_id;

        $validator = Validator::make($request->only('college_id', 'college_head'), [
            'college_id' => 'required|array|min:1',
            'college_id.*' => 'exists:colleges,id',
            'college_head' => 'required|exists:employees,id',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // Check for duplicate assignment (ignore self)
        if (CollegeHead::where('college_head', $request->college_head)->where('id', '!=', $id)->exists()) {
            return response()->json(['errors' => ['This college head is already assigned to another record.']]);
        }

        CollegeHead::whereId($id)->update([
            'college_id' => implode(',', $request->college_id),
            'college_head' => $request->college_head,
        ]);

        return response()->json(['success' => __('Data is successfully updated')]);
    }

    public function delete($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['success' => 'This feature is disabled for demo!']);
        }

        if (!auth()->user()->can('delete-college_head')) {
            return response()->json(['success' => __('You are not authorized')]);
        }

        CollegeHead::whereId($id)->delete();
        return response()->json(['success' => __('College head deleted successfully.')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        if (!auth()->user()->can('delete-college_head')) {
            return response()->json(['success' => __('You are not authorized')]);
        }

        $deleted = CollegeHead::whereIn('id', $request['college_headIdArray'])->delete();
        return $deleted
            ? response()->json(['success' => __('Selected college heads deleted successfully.')])
            : response()->json(['error' => 'Unable to delete selected college heads.']);
    }
}
