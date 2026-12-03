<?php

namespace App\Http\Controllers;

use App\Models\College;
use App\Models\Employee;
use App\Models\LogisticComplaintAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class LogisticComplaintAuthorityController extends Controller
{
    public function index()
    {
        $colleges = College::get();

        if (request()->ajax()) {
            $logistic_complaint_authority = DB::table('logistic_complaint_authority')
                ->leftJoin('colleges', 'logistic_complaint_authority.college_id', '=', 'colleges.id')
                ->select(
                    'colleges.name as college_name',
                    'logistic_complaint_authority.*'
                )
                ->get();

            // Process each record to get employee names
            foreach ($logistic_complaint_authority as $record) {
                // Get I Authority names
                if ($record->I_authority) {
                    $iIds = explode(',', $record->I_authority);
                    $iEmployees = Employee::whereIn('id', $iIds)->get();
                    $record->I_authority_names = $iEmployees->map(function($emp) {
                        return $emp->full_name; // Assuming you have a full_name accessor
                    })->implode(', ');
                } else {
                    $record->I_authority_names = '';
                }

                // Get II Authority names
                if ($record->II_authority) {
                    $iiIds = explode(',', $record->II_authority);
                    $iiEmployees = Employee::whereIn('id', $iiIds)->get();
                    $record->II_authority_names = $iiEmployees->map(function($emp) {
                        return $emp->full_name;
                    })->implode(', ');
                } else {
                    $record->II_authority_names = '';
                }
            }

            return datatables()->of($logistic_complaint_authority)
                ->addColumn('I_authority_name', function ($data) {
                    return $data->I_authority_names;
                })
                ->addColumn('II_authority_name', function ($data) {
                    return $data->II_authority_names;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-logistic_complaint_authority')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-logistic_complaint_authority')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        
        return view('organization.logistic-complaint-authority.index', compact('colleges'));
    }

    

    public function store(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('store-logistic_complaint_authority')) {
            $validator = Validator::make(
                $request->only('college_id', 'I_authority', 'II_authority', 'complaint'),
                [
                    'college_id' => 'required|exists:colleges,id',
                    'I_authority' => 'required|array',
                    'I_authority.*' => 'exists:employees,id',
                    'II_authority' => 'required|array',
                    'II_authority.*' => 'exists:employees,id',
                    'complaint' => 'required',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            // Check duplicate
            $exists = LogisticComplaintAuthority::where('college_id', $request->college_id)
                        ->where('complaint', $request->complaint)
                        ->exists();

            if ($exists) {
                return response()->json([
                    'errors' => ['This complaint authority already exists for the selected College/Institute.']
                ]);
            }

            $data = [
                'college_id' => $request->college_id,
                'I_authority' => $request->I_authority ? implode(',', $request->I_authority) : null,
                'II_authority' => $request->II_authority ? implode(',', $request->II_authority) : null,
                'complaint' => $request->complaint,
            ];

            LogisticComplaintAuthority::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }
        return response()->json(['success' => __('You are not authorized')]);
    }

    public function edit($id)
    {
        if (request()->ajax()) {
            $data = LogisticComplaintAuthority::findOrFail($id);
            
            // Convert comma-separated strings to arrays for select2/multiple select
            $data->I_authority = $data->I_authority ? explode(',', $data->I_authority) : [];
            $data->II_authority = $data->II_authority ? explode(',', $data->II_authority) : [];
            
            return response()->json([
                'data' => $data
            ]);
        }
    }

    public function update(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('edit-logistic_complaint_authority')) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('college_id', 'I_authority', 'II_authority', 'complaint'),
                [
                    'college_id' => 'required|exists:colleges,id',
                    'I_authority' => 'required|array',
                    'I_authority.*' => 'exists:employees,id',
                    'II_authority' => 'required|array',
                    'II_authority.*' => 'exists:employees,id',
                    'complaint' => 'required',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            // Check duplicate
            $exists = LogisticComplaintAuthority::where('college_id', $request->college_id)
                        ->where('complaint', $request->complaint)
                        ->where('id','!=', $id)
                        ->exists();

            if ($exists) {
                return response()->json([
                    'errors' => ['This complaint authority already exists for the selected College/Institute.']
                ]);
            }

            $data = [
                'college_id' => $request->college_id,
                'I_authority' => $request->I_authority ? implode(',', $request->I_authority) : null,
                'II_authority' => $request->II_authority ? implode(',', $request->II_authority) : null,
                'complaint' => $request->complaint,
            ];

            LogisticComplaintAuthority::whereId($id)->update($data);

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

        if ($logged_user->can('delete-logistic_complaint_authority')) {
            LogisticComplaintAuthority::whereId($id)->delete();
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

        if ($logged_user->can('delete-logistic_complaint_authority')) {
            $logistic_complaint_authority_id = $request['logistic_complaint_authorityIdArray'];
            $logistic_complaint_authority = LogisticComplaintAuthority::whereIntegerInRaw('id', $logistic_complaint_authority_id);
            if ($logistic_complaint_authority->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('Logistic Complaint Authority')])]);
            } else {
                return response()->json(['error' => 'Error selected Logistic Complaint Authority can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }

    // Add this method to get employees by college
    public function getEmployeesByCollege($collegeId)
    {
        $employees = Employee::leftjoin('name_prefixes', 'employees.prefix_id', '=', 'name_prefixes.id')
            ->select(
                'employees.*',
                'employees.first_name',
                'employees.last_name',
                'name_prefixes.prefix_name',
            )
            // ->where('employees.college_id', $collegeId)
            ->get();
        return response()->json($employees);
    }

}