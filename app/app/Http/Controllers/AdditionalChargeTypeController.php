<?php

namespace App\Http\Controllers;

use App\Models\AdditionalChargeType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AdditionalChargeTypeController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(AdditionalChargeType::orderBy('id', 'desc')->get())
                ->setRowId(function ($row) {
                    return $row->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm" title="Edit" style="border-radius:6px; padding: 4px 10px;"><i class="dripicons-pencil"></i></button>';
                    $button .= '&nbsp;&nbsp;';
                    $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm" title="Delete" style="border-radius:6px; padding: 4px 10px;"><i class="dripicons-trash"></i></button>';
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('organization.additional_charge_type.index');
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function store(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3 || $logged_user->can('store-details-employee')) {
            $validator = Validator::make(
                $request->only('charge_type_name', 'status'),
                [
                    'charge_type_name' => 'required|string|max:255|unique:additional_charge_types,charge_type_name',
                    'status' => 'required|string',
                ],
                [
                    'charge_type_name.required' => 'Additional Charge Type name is required.',
                    'charge_type_name.unique' => 'This Additional Charge Type already exists.',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            AdditionalChargeType::create([
                'charge_type_name' => trim($request->charge_type_name),
                'status' => $request->status,
            ]);

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = AdditionalChargeType::findOrFail($id);
            return response()->json([
                'data' => $data,
            ]);
        }
        return response()->json(['error' => __('Invalid Request')], 400);
    }

    /**
     * Update the specified resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3 || $logged_user->can('store-details-employee')) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('charge_type_name', 'status'),
                [
                    'charge_type_name' => 'required|string|max:255|unique:additional_charge_types,charge_type_name,' . $id,
                    'status' => 'required|string',
                ],
                [
                    'charge_type_name.required' => 'Additional Charge Type name is required.',
                    'charge_type_name.unique' => 'This Additional Charge Type already exists.',
                ]
            );

            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }

            $chargeType = AdditionalChargeType::findOrFail($id);
            $chargeType->update([
                'charge_type_name' => trim($request->charge_type_name),
                'status' => $request->status,
            ]);

            return response()->json(['success' => __('Data is successfully updated')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function destroy($id)
    {
        $logged_user = auth()->user();
        if ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3 || $logged_user->can('store-details-employee')) {
            $chargeType = AdditionalChargeType::findOrFail($id);
            $chargeType->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }

    /**
     * Delete multiple records by selection.
     *
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->role_users_id == 1 || $logged_user->role_users_id == 3 || $logged_user->can('store-details-employee')) {
            $ids = $request->chargeTypeIdArray ?? [];
            if (!empty($ids)) {
                AdditionalChargeType::whereIn('id', $ids)->delete();
                return response()->json(['success' => __('Selected Additional Charge Types have been deleted.')]);
            }
            return response()->json(['error' => 'No records selected for deletion.']);
        }

        return response()->json(['error' => __('You are not authorized')], 403);
    }
}
