<?php

namespace App\Http\Controllers;

use App\Models\Donation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DonationController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(Donation::get())
                ->setRowId(function ($donation) {
                    return $donation->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-c')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-donation')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.donation.index');
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|unique:donation,name,except,id',
            'status' => 'required',

        ]);

        if ($validator->fails())
        {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $donation = Donation::create($request->all());

        return response()->json(['success' => 'Donation added successfully']);
    }

    public function edit($id)
    {
        $donation = Donation::find($id);
        return response()->json(['data' => $donation]);
    }

    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|unique:donation,name,except,id',
            'status' => 'required',
        ]);

        if ($validator->fails())
        {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        Donation::whereId($request->hidden_id)->update([
        'name' => $request->name,
        'status' => $request->status,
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
            Donation::whereId($id)->delete();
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
                $donation = Donation::whereIn('id', $donation_id);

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
