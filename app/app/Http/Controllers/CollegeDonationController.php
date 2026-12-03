<?php

namespace App\Http\Controllers;

use App\Models\CollegeDonation;
use Illuminate\Support\Facades\Validator;

use App\Models\College;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;


class CollegeDonationController extends Controller
{
   


    public function index()
    {
        if (request()->ajax()) {
            $data = DB::table('college_donation')
                ->leftJoin('colleges', 'college_donation.college_type', '=', 'colleges.id')
                ->select('college_donation.*', 'colleges.name as college_name')
                ->get();

            return datatables()->of($data)
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-c')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }

                    // if (auth()->user()->can('delete-college_donation')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }

                    
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }

        return view('organization.college_donation.index');
    }


    public function store(Request $request)
    {
        // dd($request->all());
        $validator = Validator::make($request->all(), [
            // 'college_tittle' => 'required|unique:college_donation,college_tittle,' . $request->id,
            'college_tittle' => 'required|unique:college_donation,college_tittle,' . ($request->id ?? 'NULL') . ',id',
            'college_type' => 'required',

        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // $collegedonation = CollegeDonation::create($request->all());
        CollegeDonation::create([
            'college_tittle' => $request->college_tittle,
            'college_type' => $request->college_type,
        ]);


        return response()->json(['success' => 'Donation added successfully']);
    }

    public function edit($id)
    {
        $donation = CollegeDonation::find($id);
        return response()->json(['data' => $donation]);
    }


    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'college_tittle' => 'required|unique:college_donation,college_tittle,' . ($request->id ?? 'NULL') . ',id',
            'college_type' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        CollegeDonation::whereId($request->hidden_id)->update([
            'college_tittle' => $request->college_tittle,
            'college_type' => $request->college_type,
        ]);


        return response()->json(['success' => 'Donation updated successfully']);
    }



    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-donation')) {
            CollegeDonation::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();

        // Check if user has permission to delete
        if ($logged_user->can('delete-donation')) {

            // Get selected GPF Interest Rate IDs
            $donation_id = $request['DonationIdArray'];

            // Check if any records are selected
            if (!empty($donation_id)) {

                // Delete selected records
                $donation = CollegeDonation::whereIn('id', $donation_id);

                // Check if records are deleted successfully
                if ($donation->delete()) {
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
