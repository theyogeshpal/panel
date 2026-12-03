<?php

namespace App\Http\Controllers;

use App\Models\designation;
use App\Models\Employee;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DesignationController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */

    public function index()
    {

        if (request()->ajax()) {
            $designations = designation::get();
            return datatables()->of($designations)
                ->setRowId(function ($designation) {
                    return $designation->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-designation')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }

                    // if (auth()->user()->can('delete-designation')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }

                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('organization.designation.index');
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        // dd($request->all());
        $logged_user = auth()->user();
        if ($logged_user->can('store-designation')) {
            $validator = Validator::make(
                $request->only('designation_name','status'),
                [
                    'designation_name' => 'required|unique:designations,designation_name',
                    // 'employee_type'=>'required',
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];

            $data['designation_name'] = $request->designation_name;
            // $data['employee_type'] = $request->employee_type;
            // Set pension scheme values based on the selected options
            // $data['gpf'] = in_array('GPF', $request->pension_scheme) ? 1 : 0;
            // $data['nps'] = in_array('NPS', $request->pension_scheme) ? 1 : 0;
            // $data['uan'] = in_array('UAN', $request->pension_scheme) ? 1 : 0;
            $data['status'] = $request->status;

            designation::create($data);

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
            $designation = designation::findOrFail($id);
            return response()->json([
                'data' => $designation,
                // 'gpf' => $designation->gpf,
                // 'nps' => $designation->nps,
                // 'uan' => $designation->uan
                'status' => $designation->status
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

        if ($logged_user->can('edit-designation')) {
            $id = $request->hidden_id;

            $data = $request->only('designation_name');

            $validator = Validator::make(
                $request->only('designation_name','status'),
                [
                    'designation_name' => 'required|unique:designations,id,'.$id,
                    // 'employee_type'=>'required'
                    'status' => 'required'
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];
            // Set pension scheme values based on the selected options
            // $data['gpf'] = in_array('GPF', $request->pension_scheme) ? 1 : 0;
            // $data['nps'] = in_array('NPS', $request->pension_scheme) ? 1 : 0;
            // $data['uan'] = in_array('UAN', $request->pension_scheme) ? 1 : 0;
            $data['designation_name'] = $request->designation_name;
            $data['status'] = $request->status;
            // $data['employee_type'] = $request->employee_type;

            designation::whereId($id)->update($data);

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

        if ($logged_user->can('delete-designation')) {
            designation::whereId($id)->delete();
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

        if ($logged_user->can('delete-designation')) {

            $designation_id = $request['designationIdArray'];
            $designation = designation::whereIntegerInRaw('id', $designation_id);
            if ($designation->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Designation')])]);
            } else {
                return response()->json(['error' => 'Error selected designation can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }
}
