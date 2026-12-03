<?php

namespace App\Http\Controllers;

use App\Models\department;
use App\Models\designation;
use App\Models\LeaveType;
use App\Models\GPFWithdrawApprovalAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;


class GPFWithdrawApprovalAuthorityController extends Controller
{
    public function index()
    {

        $designations = designation::get();

        if (request()->ajax()) {

            $gpf_withdraw_approval_authority = DB::table('gpf_withdraw_approval_authority')
                ->leftJoin('designations as d1', 'gpf_withdraw_approval_authority.I_authority', '=', 'd1.id')
                ->leftJoin('designations as d2', 'gpf_withdraw_approval_authority.II_authority', '=', 'd2.id')
                ->leftJoin('designations as d3', 'gpf_withdraw_approval_authority.III_authority', '=', 'd3.id')
                ->leftJoin('designations as d4', 'gpf_withdraw_approval_authority.IV_authority', '=', 'd4.id')
                ->select(
                    'gpf_withdraw_approval_authority.*',
                    'd1.designation_name as I_authority_name',
                    'd2.designation_name as II_authority_name',
                    'd3.designation_name as III_authority_name',
                    'd4.designation_name as IV_authority_name',
                )
                ->get();


            return datatables()->of($gpf_withdraw_approval_authority)

                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-gpf_withdraw_approval_authority')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('edit-gpf_withdraw_approval_authority')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action', 'status'])
                ->make(true);
        }
        return view('organization.gpf-withdraw-approval-authority.index', compact('designations'));
    }


    public function store(Request $request)
{
    $logged_user = auth()->user();

    if ($logged_user->can('store-gpf_withdraw_approval_authority')) {

        $validator = Validator::make(
            $request->only('I_authority', 'II_authority', 'III_authority', 'IV_authority'),
            [
                'I_authority' => 'required|exists:designations,id',
                'II_authority' => 'nullable|exists:designations,id',
                'III_authority' => 'nullable|exists:designations,id',
                'IV_authority' => 'nullable|exists:designations,id',
            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }


        GPFWithdrawApprovalAuthority::create([
            'I_authority' => $request->I_authority,
            'II_authority' => $request->II_authority,
            'III_authority' => $request->III_authority,
            'IV_authority' => $request->IV_authority,
        ]);

        return response()->json(['success' => __('Data Added successfully.')]);
    }

    return response()->json(['success' => __('You are not authorized')]);
}



    public function edit($id)
    {

        if (request()->ajax()) {
            $data = GPFWithdrawApprovalAuthority::findOrFail($id);
            return response()->json([
                'data' => [
                    'id' => $data->id,
                    'I_authority' => $data->I_authority,
                    'II_authority' => $data->II_authority,
                    'III_authority' => $data->III_authority,
                    'IV_authority' => $data->IV_authority,
                ]
            ]);
        }
    }



    public function update(Request $request)
{
    $logged_user = auth()->user();

    if (!$logged_user->can('edit-gpf_withdraw_approval_authority')) {
        return response()->json(['errors' => [__('You are not authorized')]]);
    }

    $id = $request->hidden_id;

    $validator = Validator::make(
        $request->only('I_authority', 'II_authority', 'III_authority', 'IV_authority'),
        [
            'I_authority' => 'required|exists:designations,id',
            'II_authority' => 'nullable|exists:designations,id',
            'III_authority' => 'nullable|exists:designations,id',
            'IV_authority' => 'nullable|exists:designations,id',
        ]
    );

    if ($validator->fails()) {
        return response()->json(['errors' => $validator->errors()->all()]);
    }


    $data = [
        'I_authority' => $request->I_authority,
        'II_authority' => $request->II_authority,
        'III_authority' => $request->III_authority,
        'IV_authority' => $request->IV_authority,
    ];

    GPFWithdrawApprovalAuthority::where('id', $id)->update($data);

    return response()->json(['success' => __('Data is successfully updated')]);
}


    public function delete($id)
    {

        if (!env('USER_VERIFIED')) {
            return response()->json(['success' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-gpf_withdraw_approval_authority')) {
            GPFWithdrawApprovalAuthority::whereId($id)->delete();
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

        if ($logged_user->can('delete-gpf_withdraw_approval_authority')) {

            $gpf_withdraw_approval_authority_id = $request['gpf_withdraw_approval_authorityIdArray'];
            $gpf_withdraw_approval_authority = GPFWithdrawApprovalAuthority::whereIntegerInRaw('id', $gpf_withdraw_approval_authority_id);
            if ($gpf_withdraw_approval_authority->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('GPF Approval Authority')])]);
            } else {
                return response()->json(['error' => 'Error selected GPF Approval Authority can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }



}
