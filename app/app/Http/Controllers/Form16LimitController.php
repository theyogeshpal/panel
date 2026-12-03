<?php

namespace App\Http\Controllers;

use App\Models\Form16Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class Form16LimitController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(Form16Limit::orderByRaw("
                                        CASE WHEN status = 'Active' THEN 1 ELSE 0 END DESC")
                                    ->orderByRaw("
                                        CASE type
                                            WHEN 'ucf_80_ccd' THEN 1
                                            WHEN '80_d' THEN 2
                                            WHEN '80_dd' THEN 3
                                            WHEN '80_u' THEN 4
                                            WHEN '80_ccg' THEN 5
                                            WHEN '80_tta' THEN 6
                                            ELSE 6
                                        END ASC
                                    ")
                                    ->orderBy('id', 'desc')
                                    ->get())
                ->setRowId(function ($data) {
                    return $data->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->role_users_id == 1) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    if (auth()->user()->role_users_id == 1) {
                        $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.form16-limit.index');
    }



    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'type' => 'required',
            'max'           => 'required',
            'status'        => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // 🔹 Agar isi type ka record Active hai to use Inactive karo
        if ($request->status === 'Active') {
            Form16Limit::where('type', $request->type)
                ->where('status', 'Active')
                ->update(['status' => 'Inactive']);
        }

        // 🔹 Naya record create karo
        Form16Limit::create([
            'type' => $request->type,
            'max'           => $request->max,
            'status'        => $request->status,
        ]);

        return response()->json([
            'success' => 'Form16 Limit saved successfully'
        ]);
    }



    public function edit($id)
    {
        if (request()->ajax()) {
            $form16_limit = Form16Limit::findOrFail($id);

            return response()->json(['data' => $form16_limit]);
        }
    }

    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'type' => 'required',
            'max'           => 'required',
            'status'        => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // 🔹 Agar record ko Active kiya ja raha hai
        if ($request->status === 'Active') {

            // Sirf isi type ke purane Active records ko Inactive karo
            Form16Limit::where('type', $request->type)
                ->where('status', 'Active')
                ->where('id', '!=', $request->hidden_id) // current record ko skip karo
                ->update(['status' => 'Inactive']);
        }

        // 🔹 Selected record update karo
        Form16Limit::whereId($request->hidden_id)->update([
            'type' => $request->type,
            'max'           => $request->max,
            'status'        => $request->status,
        ]);

        return response()->json([
            'success' => 'Form16 Limit updated successfully'
        ]);
    }



    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 1) {
            Form16Limit::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();

        // Check if user has permission to delete
        if (auth()->user()->role_users_id == 1) {

            // Get selected DA IDs
            $form16_limit_id = $request['Form16LimitIdArray'];

            // Check if any records are selected
            if (!empty($form16_limit_id)) {

                // Delete selected records
                $form16_limit = Form16Limit::whereIn('id', $form16_limit_id);

                // Check if records are deleted successfully
                if ($form16_limit->delete()) {
                    return response()->json(['success' => 'Selected records deleted successfully']);
                }

                return response()->json(['error' => 'Error, selected records cannot be deleted']);
            }

            // No records selected
            return response()->json(['error' => 'No records selected']);
        }

        // User not authorized
        return response()->json(['error' => 'You are not authorized']);
    }
}
