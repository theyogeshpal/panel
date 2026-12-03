<?php

namespace App\Http\Controllers;

use App\Models\designation;
use App\Models\IncreamentOfferApprovalAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;


class IncreamentOfferApprovalAuthorityController extends Controller
{
    public function index()
    {

        $designations1 = designation::whereIn('id',[11])->get(); // Account officer/ Establishment office  ids
        $designations2 = designation::whereIn('id',[5])->get();  // Dean id
        $designations3 = designation::whereIn('id',[37,115])->get(); // Deputy Finance Comptroller/Financial Advisor ids
        $designations4 = designation::whereIn('id',[33])->get(); // Comptroller id
        $designations5 = designation::whereIn('id',[1])->get();  // Vice Chancellor id

        $increament_offer_approval_authority_data = DB::table('increament_offer_approval_authority')->exists();

        if (request()->ajax()) {

            $increament_offer_approval_authority = DB::table('increament_offer_approval_authority')
                ->leftJoin('designations as d1', 'increament_offer_approval_authority.I_authority', '=', 'd1.id')
                ->leftJoin('designations as d2', 'increament_offer_approval_authority.II_authority', '=', 'd2.id')
                ->leftJoin('designations as d3', 'increament_offer_approval_authority.III_authority', '=', 'd3.id')
                ->leftJoin('designations as d4', 'increament_offer_approval_authority.IV_authority', '=', 'd4.id')
                ->leftJoin('designations as d5', 'increament_offer_approval_authority.V_authority', '=', 'd5.id')
                ->select(
                    'increament_offer_approval_authority.*',
                    'd1.designation_name as I_authority_name',
                    'd2.designation_name as II_authority_name',
                    'd3.designation_name as III_authority_name',
                    'd4.designation_name as IV_authority_name',
                    'd5.designation_name as V_authority_name',
                )
                ->get();


            return datatables()->of($increament_offer_approval_authority)

                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-increament_approval_authority')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('edit-increament_approval_authority')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action', 'status'])
                ->make(true);
        }
        return view('organization.increament-offer-approval-authority.index', compact(
            'designations1',
            'designations2',
            'designations3',
            'designations4',
            'designations5',
            'increament_offer_approval_authority_data',
            ));
    }


    public function store(Request $request)
{
    $logged_user = auth()->user();

    if ($logged_user->can('store-increament_approval_authority')) {

        $validator = Validator::make(
            $request->only('I_authority', 'II_authority', 'III_authority', 'IV_authority', 'V_authority'),
            [
                'I_authority' => 'required|exists:designations,id',
                'II_authority' => 'required|exists:designations,id',
                'III_authority' => 'required|exists:designations,id',
                'IV_authority' => 'required|exists:designations,id',
                'V_authority' => 'required|exists:designations,id',
            ]
        );

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }


        IncreamentOfferApprovalAuthority::create([
            'I_authority' => $request->I_authority,
            'II_authority' => $request->II_authority,
            'III_authority' => $request->III_authority,
            'IV_authority' => $request->IV_authority,
            'V_authority' => $request->V_authority,
        ]);

        return response()->json(['success' => __('Data Added successfully.')]);
    }

    return response()->json(['success' => __('You are not authorized')]);
}



    public function edit($id)
    {

        if (request()->ajax()) {
            $data = IncreamentOfferApprovalAuthority::findOrFail($id);
            return response()->json([
                'data' => [
                    'id' => $data->id,
                    'I_authority' => $data->I_authority,
                    'II_authority' => $data->II_authority,
                    'III_authority' => $data->III_authority,
                    'IV_authority' => $data->IV_authority,
                    'V_authority' => $data->V_authority,
                ]
            ]);
        }
    }



    public function update(Request $request)
{
    $logged_user = auth()->user();

    if (!$logged_user->can('edit-increament_approval_authority')) {
        return response()->json(['errors' => [__('You are not authorized')]]);
    }

    $id = $request->hidden_id;

    $validator = Validator::make(
        $request->only('I_authority', 'II_authority', 'III_authority', 'IV_authority', 'V_authority'),
        [
            'I_authority' => 'required|exists:designations,id',
            'II_authority' => 'required|exists:designations,id',
            'III_authority' => 'required|exists:designations,id',
            'IV_authority' => 'required|exists:designations,id',
            'V_authority' => 'required|exists:designations,id',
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
        'V_authority' => $request->V_authority,
    ];

    IncreamentOfferApprovalAuthority::where('id', $id)->update($data);

    return response()->json(['success' => __('Data is successfully updated')]);
}


    public function delete($id)
    {

        if (!env('USER_VERIFIED')) {
            return response()->json(['success' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-increament_approval_authority')) {
            IncreamentOfferApprovalAuthority::whereId($id)->delete();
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

        if ($logged_user->can('delete-increament_approval_authority')) {

            $increament_offer_approval_authority_id = $request['increament_offer_approval_authorityIdArray'];
            $increament_offer_approval_authority = IncreamentOfferApprovalAuthority::whereIntegerInRaw('id', $increament_offer_approval_authority_id);
            if ($increament_offer_approval_authority->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('Increament Offer Approval Authority')])]);
            } else {
                return response()->json(['error' => 'Error selected Increament Offer Approval Authority can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }



}
