<?php

namespace App\Http\Controllers;


use App\Models\GPFInterestRate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class GPFInterestRateController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(GPFInterestRate::get())
                ->setRowId(function ($gpf_interest_rate) {
                    return $gpf_interest_rate->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-c')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }

                    // if (auth()->user()->can('delete-gpf-interest-rate')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }

                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.gpf_interest_rate.index');
    }



    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // 🔹 Agar naya record "active" ho to purane sabko "inactive" kar do
        if ($request->status == 'Active') {
            GPFInterestRate::where('status', 'Active')->update(['status' => 'Inactive']);
        }

        // 🔹 Naya record create karo
        $gpf_interest_rate = GPFInterestRate::create($request->all());

        return response()->json(['success' => 'New GPF Interest Rate added successfully']);
    }


    public function edit($id)
    {
        if (request()->ajax()) {
            $gpf_interest_rate = GPFInterestRate::findOrFail($id);

            return response()->json(['data' => $gpf_interest_rate]);
        }
    }

    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // Agar record ko Active kiya ja raha hai
        if ($request->status == 'Active') {
            // Sab purane active records ko inactive kar do
            GPFInterestRate::where('status', 'Active')->update(['status' => 'Inactive']);
        }

        // Ab selected id ko update karo
        GPFInterestRate::whereId($request->hidden_id)->update([
            'name' => $request->name,
            'status' => $request->status
        ]);


        return response()->json(['success' => 'GPF Interest updated successfully']);
    }


    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-gpf-interest-rate')) {
            GPFInterestRate::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }
    //         public function delete_by_selection(Request $request)
    // {

    //     $logged_user = auth()->user();

    //     if ($logged_user->can('delete-family-relation')) {

    //         $family_relation_id = $request['familyRelationIdArray'];
    //         $family_relation = FamilyRelation::whereIntegerInRaw('id', $family_relation_id);

    //         if ($family_relation->delete()) {
    //             return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Family Relation')])]);
    //         } else {
    //             return response()->json(['error' => 'Error,selected users can not be deleted']);
    //         }
    //     }
    //     return response()->json(['success' => __('You are not authorized')]);
    // }

    // public function delete_by_selection(Request $request)
    //     {
    //         $logged_user = auth()->user();
    //         if ($logged_user->can('delete-gpf-interest-rate')) {
    //             $gpf_interest_rate_id = $request['GPFInterestRateIdArray'];
    //             if (!empty($gpf_interest_rate_id)) {
    //                 $gpf_interest_rate = GPFInterestRate::whereIn('id', $gpf_interest_rate_id)->get();
    //                 if ($gpf_interest_rate->delete()) {
    //                     return response()->json(['success' => 'Selected records deleted successfully']);
    //                 }
    //                 return response()->json(['error' => 'Error, selected records cannot be deleted']);
    //             }
    //             return response()->json(['error' => 'No records selected']);
    //         }
    //         return response()->json(['error' => 'You are not authorized']);
    //     }

    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();

        // Check if user has permission to delete
        if ($logged_user->can('delete-gpf-interest-rate')) {

            // Get selected GPF Interest Rate IDs
            $gpf_interest_rate_id = $request['GPFInterestRateIdArray'];

            // Check if any records are selected
            if (!empty($gpf_interest_rate_id)) {

                // Delete selected records
                $gpf_interest_rate = GPFInterestRate::whereIn('id', $gpf_interest_rate_id);

                // Check if records are deleted successfully
                if ($gpf_interest_rate->delete()) {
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
