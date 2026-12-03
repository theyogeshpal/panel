<?php

namespace App\Http\Controllers;

use App\Models\Form16NewTaxRegimeSlab;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class Form16NewTaxRegimeSlabController extends Controller
{
    public function index()
    {
        $financial_years = DB::table('financial_years')->get();

        if (request()->ajax()) {

            $form16_new_tax_regime_slab = Form16NewTaxRegimeSlab::select(
                                            'form16_new_tax_regime_slabs.*',
                                            'financial_years.name as financial_year_name'
                                        )
                                        ->leftJoin('financial_years','financial_years.id','=','form16_new_tax_regime_slabs.financial_year_id')  
                                        ->orderByRaw("CASE WHEN status = 'Active' THEN 1 ELSE 0 END DESC")
                                        ->orderByRaw("
                                            CASE type
                                                WHEN '0_4' THEN 1
                                                WHEN '4_8' THEN 2
                                                WHEN '8_12' THEN 3
                                                WHEN '12_16' THEN 4
                                                WHEN '16_20' THEN 5
                                                WHEN '20_24' THEN 6
                                                WHEN '24_above' THEN 7
                                                ELSE 7
                                            END ASC
                                        ")
                                        ->orderBy('form16_new_tax_regime_slabs.id', 'desc')
                                        ->get();

            return datatables()->of($form16_new_tax_regime_slab)
                ->setRowId(function ($data) {
                    return $data->id;
                })
                ->addColumn('financial_year_name', function ($row)
				{
					return $row->financial_year_name ?? '';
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
        return view('organization.form16_new_tax_regime_slab.index', compact('financial_years'));
    }



    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'financial_year_id'             => 'required',
            'type'                          => 'required',
            'percentage'                    => 'required',
            'status'                        => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // 🔹 Agar isi type ka record Active hai to use Inactive karo
        if ($request->status === 'Active') {
            Form16NewTaxRegimeSlab::where('type', $request->type)
                ->where('status', 'Active')
                ->update(['status' => 'Inactive']);
        }

        // 🔹 Naya record create karo
        Form16NewTaxRegimeSlab::create([
            'financial_year_id'             => $request->financial_year_id,
            'type'                          => $request->type,
            'percentage'                    => $request->percentage,
            'status'                        => $request->status,
        ]);

        return response()->json([
            'success' => 'Form16 New Tax Regime Slab saved successfully'
        ]);
    }



    public function edit($id)
    {

        if (request()->ajax()) {
            $form16_new_tax_regime_slab = Form16NewTaxRegimeSlab::findOrFail($id);

            return response()->json(['data' => $form16_new_tax_regime_slab]);
        }
    }

    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'financial_year_id'             => 'required',
            'type'                          => 'required',
            'percentage'                    => 'required',
            'status'                        => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // 🔹 Agar record ko Active kiya ja raha hai
        if ($request->status === 'Active') {

            // Sirf isi type ke purane Active records ko Inactive karo
            Form16NewTaxRegimeSlab::where('type', $request->type)
                ->where('status', 'Active')
                ->where('id', '!=', $request->hidden_id) // current record ko skip karo
                ->update(['status' => 'Inactive']);
        }

        // 🔹 Selected record update karo
        Form16NewTaxRegimeSlab::whereId($request->hidden_id)->update([
            'financial_year_id'     => $request->financial_year_id,
            'type'                  => $request->type,
            'percentage'            => $request->percentage,
            'status'                => $request->status,
        ]);

        return response()->json([
            'success' => 'Form16 New Tax Regime Slab updated successfully'
        ]);
    }



    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 1) {
            Form16NewTaxRegimeSlab::whereId($id)->delete();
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
            $form16_new_tax_regime_slab_id = $request['Form16NewTaxRegimeSlabIdArray'];

            // Check if any records are selected
            if (!empty($form16_new_tax_regime_slab_id)) {

                // Delete selected records
                $form16_new_tax_regime_slab = Form16NewTaxRegimeSlab::whereIn('id', $form16_new_tax_regime_slab_id);

                // Check if records are deleted successfully
                if ($form16_new_tax_regime_slab->delete()) {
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
