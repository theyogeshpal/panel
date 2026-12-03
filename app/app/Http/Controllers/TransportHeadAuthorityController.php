<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;

class TransportHeadAuthorityController extends Controller
{
    public function index()
    {
        $designations = DB::table('designations')->get();

        $data = DB::table('transport_head_authority')->first();

        $selected_ids = $data ? explode(',', $data->designation_id) : [];

        $designations_data = [];

        if ($data) {
            $designations_data = DB::table('designations')
                ->whereIn('id', $selected_ids)
                ->get();
        }

        return view('transport-head-authority.index', compact('designations', 'designations_data', 'selected_ids'));
    }

    public function storeOrUpdate(Request $request)
    {
        $request->validate([
            'designation_id' => 'required|array|min:1',
        ]);

        $ids_csv = implode(',', $request->designation_id);

        $existing = DB::table('transport_head_authority')->first();

        if ($existing) {
            DB::table('transport_head_authority')
                ->where('id', $existing->id)
                ->update([
                    'designation_id' => $ids_csv,
                    'updated_at' => now()
                ]);
            return redirect()->back()->with('success', 'Designations updated successfully!');
        } else {
            DB::table('transport_head_authority')
                ->insert([
                    'designation_id' => $ids_csv,
                    'created_at' => now(),
                    'updated_at' => now()
                ]);
            return redirect()->back()->with('success', 'Designations added successfully!');
        }
    }
}
