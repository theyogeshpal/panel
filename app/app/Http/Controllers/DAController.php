<?php

namespace App\Http\Controllers;


use App\Models\DA;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DAController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(DA::orderByRaw("CASE WHEN status = 'Active' THEN 1 ELSE 0 END DESC")
            ->orderBy('id', 'desc')
            ->get())
                ->setRowId(function ($da) {
                    return $da->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-DA')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    
                    // if (auth()->user()->can('delete-DA')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }

                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.da.index');
    }



    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required',
            'da_type' => 'required',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }


        // 🔹 Agar naya record "active" ho to purane sabko "inactive" kar do
        if ($request->status == 'Active') {
            DA::where('status', 'Active')->update(['status' => 'Inactive']);
        }

        // 🔹 Naya record create karo
        $da = DA::create($request->all());

        return response()->json(['success' => 'New DA added successfully']);
    }


    public function edit($id)
    {
        if (request()->ajax()) {
            $da = DA::findOrFail($id);

            return response()->json(['data' => $da]);
        }
    }

    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required',
            'da_type' => 'required',
            'status' => 'required',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        // Agar record ko Active kiya ja raha hai
        if ($request->status == 'Active') {
            // Sab purane active records ko inactive kar do
            DA::where('status', 'Active')->update(['status' => 'Inactive']);
        }

        // Ab selected id ko update karo
        DA::whereId($request->hidden_id)->update([
            'name' => $request->name,
            'da_type' => $request->da_type,
            'status' => $request->status
        ]);


        return response()->json(['success' => 'DA updated successfully']);
    }


    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-DA')) {
            DA::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);
        }

        return response()->json(['success' => __('You are not authorized')]);
    }


    public function delete_by_selection(Request $request)
    {
        $logged_user = auth()->user();

        // Check if user has permission to delete
        if ($logged_user->can('delete-DA')) {

            // Get selected DA IDs
            $da_id = $request['DAIdArray'];

            // Check if any records are selected
            if (!empty($da_id)) {

                // Delete selected records
                $da = DA::whereIn('id', $da_id);

                // Check if records are deleted successfully
                if ($da->delete()) {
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
