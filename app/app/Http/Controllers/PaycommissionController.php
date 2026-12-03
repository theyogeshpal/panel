<?php

namespace App\Http\Controllers;

use App\Models\Paycommission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class PaycommissionController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */

    public function index()
    {

        if (request()->ajax()) {
            return datatables()->of(Paycommission::get())
                ->setRowId(function ($paycommission) {
                    return $paycommission->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-paycommission')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-paycommission')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.paycommission.index');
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
        if ($logged_user->can('store-paycommission')) {
            $validator = Validator::make(
                $request->only('paycommission_name','status'),
                [
                    'paycommission_name' => 'required|unique:paycommissions,paycommission_name',
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            
            $data = [];

            $data['paycommission_name'] = $request->paycommission_name;
            $data['status'] = $request->status;
            
            Paycommission::create($data);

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
            $data = Paycommission::findOrFail($id);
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

        if ($logged_user->can('edit-paycommission')) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('paycommission_name','status'),
                [
                    'paycommission_name' => 'required|unique:paycommissions,paycommission_name,' . $id,
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];
            $data['paycommission_name'] = $request->paycommission_name;
            $data['status'] = $request->status;

            Paycommission::whereId($id)->update($data);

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

        if ($logged_user->can('delete-paycommission')) {
            Paycommission::whereId($id)->delete();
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

        if ($logged_user->can('delete-paycommission')) {

            $paycommission_id = $request['paycommissionIdArray'];
            $paycommission = Paycommission::whereIntegerInRaw('id', $paycommission_id);
            if ($paycommission->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => __('Pay Commission')])]);
            } else {
                return response()->json(['error' => 'Error selected paycommission can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }
}
