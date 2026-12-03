<?php

namespace App\Http\Controllers;

use App\Models\EmployeeType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EmployeeTypeController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */

    public function index()
    {

        if (request()->ajax()) {
            return datatables()->of(EmployeeType::get())
                ->setRowId(function ($employee_type) {
                    return $employee_type->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-employee-type')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-employee-type')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.employee_type.index');
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-employee-type')) {
            $validator = Validator::make(
                $request->only('name','retirement_year','status'),
                [
                    'name' => 'required|unique:employee_types',
                    // 'retirement_year' => 'required|numeric',
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];

            $data['name'] = $request->name;
            // $data['retirement_year'] = $request->retirement_year;
            $data['status'] = $request->status;

            EmployeeType::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);

    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = EmployeeType::findOrFail($id);
            return response()->json([
                'data' => $data,
            ]);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('edit-employee-type')) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('name','retirement_year','status'),
                [
                    'name' => 'required|unique:employee_types,name,' . $id,
                    // 'retirement_year' => 'required|numeric',
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];
            $data['name'] = $request->name;
            // $data['retirement_year'] = $request->retirement_year;
            $data['status'] = $request->status;

            EmployeeType::whereId($id)->update($data);

            return response()->json(['success' => __('Data is successfully updated')]);
        } else {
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
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-employee-type')) {
            EmployeeType::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);

        }
        return response()->json(['success' => __('You are not authorized')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-employee-type')) {

            $employee_type_id = $request['namePrefixIdArray'];
            $employee_type = EmployeeType::whereIntegerInRaw('id', $employee_type_id);
            if ($employee_type->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => __('Name Prefix')])]);
            } else {
                return response()->json(['error' => 'Error selected name prefix can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }
}
