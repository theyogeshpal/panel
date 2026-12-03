<?php

namespace App\Http\Controllers;

use App\Models\department;
use App\Models\designation;
use App\Models\ResignationApprovalAuthority;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class ResignationApprovalAuthorityController extends Controller
{
        public function index()
    {

        $designations = designation::get();
       

        if (request()->ajax()) {

            $resignation_approval_authority = DB::table('resignation_approval_authority')
                ->leftJoin('designations as d1', 'resignation_approval_authority.I_authority', '=', 'd1.id')
                ->leftJoin('designations as d2', 'resignation_approval_authority.II_authority', '=', 'd2.id')
                ->leftJoin('designations as d3', 'resignation_approval_authority.III_authority', '=', 'd3.id')
                ->select(
                    'resignation_approval_authority.*',
                    'd1.designation_name as I_authority_name',
                    'd2.designation_name as II_authority_name',
                    'd3.designation_name as III_authority_name',
                )
                ->get();

            return datatables()->of($resignation_approval_authority)

              
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-resignation_approval_authority')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('edit-resignation_approval_authority')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action', 'status'])
                ->make(true);
        }
        return view('organization.resignation_approval_authority.index', compact('designations'));
    }


    public function store(Request $request)
    {

        // dd($request->all());
        $logged_user = auth()->user();

        if ($logged_user->can('store-resignation_approval_authority')) {

            $validator = Validator::make(
                $request->only('I_authority', 'II_authority','III_authority'),
                [
                    'I_authority' => 'required|exists:designations,id',
                    'II_authority' => 'nullable|exists:designations,id',
                    'III_authority' => 'nullable|exists:designations,id',
                    
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

           
            $data = [
                'I_authority' => $request->I_authority,
                'II_authority' => $request->II_authority,
                'III_authority' => $request->III_authority,
            ];

            ResignationApprovalAuthority::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }
        return response()->json(['success' => __('You are not authorized')]);
    }


    public function edit($id)
    {

        if (request()->ajax()) {
            $data = ResignationApprovalAuthority::findOrFail($id);
            return response()->json([
                'data' => [
                    'id' => $data->id,
                    'I_authority' => $data->I_authority,
                    'II_authority' => $data->II_authority,
                    'III_authority' => $data->III_authority,
                ]
            ]);
        }
    }



    public function update(Request $request)
    {

        $logged_user = auth()->user();

        if ($logged_user->can('edit-resignation_approval_authority')) {
            $id = $request->hidden_id;

          

            $validator = Validator::make(
                $request->only('I_authority', 'II_authority','III_authority'),
                [
                    'I_authority' => 'required|exists:designations,id',
                    'II_authority' => 'nullable|exists:designations,id',
                    'III_authority' => 'nullable|exists:designations,id',
                    
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

          

            $data = [
                'I_authority' => $request->I_authority,
                'II_authority' => $request->II_authority,
                'III_authority' => $request->III_authority,
            ];

            // Either no active exists, or we are setting status = 0 → proceed
            ResignationApprovalAuthority::whereId($id)->update($data);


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

        if ($logged_user->can('delete-resignation_approval_authority')) {
            ResignationApprovalAuthority::whereId($id)->delete();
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

        if ($logged_user->can('delete-resignation_approval_authority')) {

            $resignation_approval_authority_id = $request['resignation_approval_authorityIdArray'];
            $resignation_approval_authority = ResignationApprovalAuthority::whereIntegerInRaw('id', $resignation_approval_authority_id);
            if ($resignation_approval_authority->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('Logistic Complaint Authority')])]);
            } else {
                return response()->json(['error' => 'Error selected Logistic Complaint Authority can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }
}
