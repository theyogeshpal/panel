<?php

namespace App\Http\Controllers;

use App\Models\Form16OldTaxRegimeSlab;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class Form16OldTaxRegimeSlabController extends Controller
{
    public function index()
    {
        $financial_years = DB::table('financial_years')->get();

        if (request()->ajax()) {

            $form16_old_tax_regime_slab = Form16OldTaxRegimeSlab::select('form16_old_tax_regime_slabs.*','financial_years.name as financial_year_name')
                                        ->leftJoin('financial_years','financial_years.id','=','form16_old_tax_regime_slabs.financial_year_id')
                                        ->orderByRaw("CASE WHEN status = 'Active' THEN 1 ELSE 0 END DESC")
                                        ->orderByRaw("
                                            CASE
                                                WHEN age='0_60' AND type='0_2.5' THEN 1
                                                WHEN age='0_60' AND type='2.5_5' THEN 2
                                                WHEN age='0_60' AND type='5_10' THEN 3
                                                WHEN age='0_60' AND type='10_above' THEN 4

                                                WHEN age='60_80' AND type='0_3' THEN 5
                                                WHEN age='60_80' AND type='3_5' THEN 6
                                                WHEN age='60_80' AND type='5_10' THEN 7
                                                WHEN age='60_80' AND type='10_above' THEN 8

                                                WHEN age='80_above' AND type='0_5' THEN 9
                                                WHEN age='80_above' AND type='5_10' THEN 10
                                                WHEN age='80_above' AND type='10_above' THEN 11

                                                ELSE 99
                                            END ASC
                                        ")
                                        ->orderBy('form16_old_tax_regime_slabs.id', 'desc')
                                        ->get();

            return datatables()->of($form16_old_tax_regime_slab)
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
        return view('organization.form16_old_tax_regime_slab.index', compact('financial_years'));
    }



    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'financial_year_id'             => 'required',
            'age'                          => 'required',
            'type'                          => 'required',
            'percentage'                    => 'required',
            'status'                        => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // 🔹 Agar isi type ka record Active hai to use Inactive karo
        if ($request->status === 'Active') {
            Form16OldTaxRegimeSlab::where('type', $request->type)
                ->where('age', $request->age)
                ->where('status', 'Active')
                ->update(['status' => 'Inactive']);
        }

        // 🔹 Naya record create karo
        Form16OldTaxRegimeSlab::create([
            'financial_year_id'             => $request->financial_year_id,
            'age'                           => $request->age,
            'type'                          => $request->type,
            'percentage'                    => $request->percentage,
            'status'                        => $request->status,
        ]);

        return response()->json([
            'success' => 'Form16 Old Tax Regime Slab saved successfully'
        ]);
    }



    public function edit($id)
    {

        if (request()->ajax()) {
            $form16_old_tax_regime_slab = Form16OldTaxRegimeSlab::findOrFail($id);

            return response()->json(['data' => $form16_old_tax_regime_slab]);
        }
    }

    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'financial_year_id'             => 'required',
            'age'                           => 'required',  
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
            Form16OldTaxRegimeSlab::where('type', $request->type)
                ->where('age', $request->age)
                ->where('status', 'Active')
                ->where('id', '!=', $request->hidden_id) // current record ko skip karo
                ->update(['status' => 'Inactive']);
        }

        // 🔹 Selected record update karo
        Form16OldTaxRegimeSlab::whereId($request->hidden_id)->update([
            'financial_year_id'     => $request->financial_year_id,
            'age'                   => $request->age,
            'type'                  => $request->type,
            'percentage'            => $request->percentage,
            'status'                => $request->status,
        ]);

        return response()->json([
            'success' => 'Form16 Old Tax Regime Slab updated successfully'
        ]);
    }



    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if (auth()->user()->role_users_id == 1) {
            Form16OldTaxRegimeSlab::whereId($id)->delete();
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
            $form16_old_tax_regime_slab_id = $request['Form16OldTaxRegimeSlabIdArray'];

            // Check if any records are selected
            if (!empty($form16_old_tax_regime_slab_id)) {

                // Delete selected records
                $form16_old_tax_regime_slab = Form16OldTaxRegimeSlab::whereIn('id', $form16_old_tax_regime_slab_id);

                // Check if records are deleted successfully
                if ($form16_old_tax_regime_slab->delete()) {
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
